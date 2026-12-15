import { cue } from '../audio/effects'
import { cityAt, cityNames, districtNames } from '../world/region/places'
import { RegionalGps } from '../world/region/gps'
import type { Point } from '../world/training-ground'
import type { Destination } from '../world/region/roads'
import { destinations, isDestination, roadNodes, roads } from '../world/region/roads'

export function createRegionalGps(signal: AbortSignal, usable: () => boolean, position: () => Point, focus: () => void) {
  const gps = new RegionalGps()
  const dialog = document.querySelector<HTMLDialogElement>('#gps-dialog')!
  const open = document.querySelector<HTMLButtonElement>('#gps-open')!
  const close = document.querySelector<HTMLButtonElement>('#gps-close')!
  const selection = document.querySelector<HTMLSelectElement>('#gps-destination')!
  const rural = document.querySelector<HTMLInputElement>('#gps-rural')!
  const status = document.querySelector<HTMLElement>('#gps-status')!
  const region = document.querySelector<HTMLElement>('#gps-region')!
  const slot = document.querySelector<HTMLElement>('#gps-map-slot')!
  const map = document.createElement('canvas')
  map.id = 'gps-map'
  map.width = 315
  map.height = 350
  map.setAttribute('role', 'img')
  map.setAttribute('aria-label', 'As três cidades e as estradas que as conectam. As linhas tracejadas indicam desvios de terra.')
  const ctx = map.getContext('2d')!
  const listeners = { signal }
  const screen = ({ x, z }: Point) => ({ x: 120 + x * 1.4, y: 326 + (z - 24) * 0.2 })

  for (const id of destinations) selection.add(new Option(roadNodes[id].name, id))

  function segment(a: Point, b: Point) {
    const first = screen(a)
    const second = screen(b)
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(second.x, second.y)
  }

  function draw(start: Point) {
    ctx.fillStyle = '#222a2d'
    ctx.fillRect(0, 0, map.width, map.height)
    ctx.fillStyle = '#344144'
    for (let x = 0; x < map.width; x += 24) ctx.fillRect(x, 0, 1, map.height)
    for (let y = 0; y < map.height; y += 24) ctx.fillRect(0, y, map.width, 1)
    ctx.fillStyle = '#e6bd81'
    ctx.font = 'bold 13px system-ui'
    ctx.fillText('▲ N', 16, 26)
    for (const road of roads) {
      ctx.strokeStyle = road.dirt ? '#a58b65' : '#818f95'
      ctx.lineWidth = road.dirt ? 2 : 4
      ctx.setLineDash(road.dirt ? [4, 4] : [])
      ctx.beginPath()
      segment(roadNodes[road.from], roadNodes[road.to])
      ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.strokeStyle = '#e6bd81'
    ctx.lineWidth = 3
    ctx.beginPath()
    let previous = start
    let length = 0
    for (const point of gps.remaining) {
      length += Math.hypot(point.x - previous.x, point.z - previous.z)
      segment(previous, point)
      previous = point
    }
    ctx.stroke()
    ctx.font = '15px system-ui, sans-serif'
    for (const [id, label] of Object.entries(cityNames)) {
      const marker = screen(roadNodes[id as keyof typeof cityNames])
      ctx.fillStyle = '#d8e0e2'
      ctx.fillRect(marker.x - 4, marker.y - 4, 8, 8)
      ctx.fillText(label, 194, marker.y - (id === 'blackwood' ? 5 : -14))
    }
    ctx.font = '12px system-ui, sans-serif'
    for (const id of Object.keys(districtNames) as (keyof typeof districtNames)[]) {
      const spot = screen(roadNodes[id])
      ctx.fillStyle = gps.destination === id ? '#ffd68e' : '#abc5c0'
      ctx.fillRect(spot.x - 3, spot.y - 3, 6, 6)
      ctx.fillText(districtNames[id], 194, spot.y + (id === 'mercado' ? 6 : 0))
    }
    for (const id of ['motel','posto','cabana'] as const) {
      const spot = screen(roadNodes[id])
      ctx.fillStyle = gps.destination === id ? '#ffd68e' : '#d6c3ab'
      ctx.fillRect(spot.x - 3, spot.y - 3, 6, 6)
      ctx.fillText(roadNodes[id].name.split(' ')[0]!, 20, spot.y + 4)
    }
    if (gps.destination) {
      const end = screen(roadNodes[gps.destination])
      ctx.beginPath()
      ctx.arc(end.x, end.y, 8, 0, 2 * Math.PI)
      ctx.stroke()
    }
    const marker = screen(start)
    ctx.fillStyle = '#84d6cb'
    ctx.beginPath()
    ctx.arc(marker.x, marker.y, 5, 0, 2 * Math.PI)
    ctx.fill()
    const destination = gps.destination && roadNodes[gps.destination].name
    const hints = {
      motel: 'Entre na recepção para passar a noite (L).',
      posto: 'Pare no pátio e use E para abastecer. Entre na loja para negociar.',
      mercado: 'Comércio de suprimentos (L).',
      pousada: 'Descanso e mudança de horário (L).',
      garagem: 'Combustível e reparo no pátio (L). Loja (L) e bancada (P) dentro da garagem.',
    }
    status.textContent = destination ? (length ? `${destination} · ${Math.round(length)} m pela rota` : `Chegada a ${destination}`)
      : 'Percurso local de Blackwood selecionado.'
    if (gps.destination && gps.destination in hints) status.textContent += ' · ' + hints[gps.destination as keyof typeof hints]
  }

  function updateSelection() {
    cue('gps')
    const origin = position()
    gps.select(isDestination(selection.value) ? selection.value : undefined, rural.checked, origin)
    draw(origin)
  }

  function show() {
    if (dialog.open || !usable()) return
    focus()
    draw(position())
    slot.append(map)
    dialog.showModal()
  }

  open.hidden = false
  region.hidden = false
  open.addEventListener('click', show, listeners)
  function hide() {
    dialog.close()
    map.remove()
    focus()
  }

  close.addEventListener('click', hide, listeners)
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    hide()
  }, listeners)
  selection.addEventListener('change', updateSelection, listeners)
  rural.addEventListener('change', updateSelection, listeners)

  return {
    gps,
    show,
    choose(destination: Destination | undefined, useDirt: boolean) {
      selection.value = destination ?? ''
      rural.checked = useDirt
      gps.select(destination, useDirt, position())
    },
    update(z: number) {
      open.disabled = !dialog.open && !usable()
      const city = cityAt(z)
      const label = city ? cityNames[city] : 'Rodovia 17'
      if (region.textContent !== label) region.textContent = label
      return city
    },
    dispose() {
      dialog.close()
      map.remove()
      open.hidden = true
      region.hidden = true
    },
  }
}
