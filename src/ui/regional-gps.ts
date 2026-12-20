import { byRidge } from '../world/region/highlands'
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
  const route = document.querySelector<HTMLSelectElement>('#gps-road')!
  const status = document.querySelector<HTMLElement>('#gps-status')!
  const region = document.querySelector<HTMLElement>('#gps-region')!
  const slot = document.querySelector<HTMLElement>('#gps-map-slot')!
  const map = document.createElement('canvas')
  map.id = 'gps-map'
  map.width = 720
  map.height = 760
  map.style.width = '360px'
  map.setAttribute('role', 'img')
  map.setAttribute('aria-label', 'Rodovia 17 ao centro, Estrada da Serra em azul a leste e estradas de terra tracejadas a oeste.')
  const ctx = map.getContext('2d')!
  ctx.scale(2,2)
  const listeners = { signal }
  const screen = ({ x, z }: Point) => ({ x: 130 + x * .88, y: 340 + (z - 24) * .2 })

  for (const id of destinations) selection.add(new Option(roadNodes[id].name, id))

  function segment(a: Point, b: Point) {
    const first = screen(a)
    const second = screen(b)
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(second.x, second.y)
  }

  function draw(start: Point) {
    ctx.fillStyle = '#17252a'
    ctx.fillRect(0,0,360,380)
    ctx.fillStyle = '#203339'
    for(let x=0;x<360;x+=20) ctx.fillRect(x,0,1,380)
    for(let y=0;y<380;y+=20) ctx.fillRect(0,y,360,1)
    ctx.fillStyle = '#284956'
    ctx.fillRect(0,screen(roadNodes.bridge).y-2,360,5)
    ctx.fillStyle = '#e6bd81'
    ctx.font = 'bold 12px system-ui'
    ctx.fillText('▲ N',12,23)
    ctx.lineCap='round'
    for(const road of roads){
      ctx.strokeStyle = road.dirt ? '#b69870' : road.ridge ? '#69c3c9' : '#87959d'
      ctx.lineWidth = road.dirt ? 1.8 : road.ridge ? 3 : 2.5
      ctx.setLineDash(road.dirt ? [3,3] : [])
      ctx.beginPath()
      segment(roadNodes[road.from],roadNodes[road.to])
      ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.font='12px system-ui'
    for(const [x,color,label] of [[12,'#69c3c9','Serra'],[94,'#b69870','Terra'],[174,'#87959d','Asfalto'],[266,'#e6bd81','Rota']] as const){
      ctx.fillStyle=color
      ctx.fillRect(x,361,18,3)
      ctx.fillStyle='#ecf0ed'
      ctx.fillText(label,x+23,367)
    }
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
    for (const [city,district,stop] of [
      ['blackwood','mercado','pineVillage'],['silent-creek','pousada','waterVillage'],['raven-falls','garagem','foundry'],
    ] as const) {
      const spot=screen(roadNodes[city])
      const y=spot.y-12
      ctx.font='bold 14px system-ui'
      ctx.fillStyle='#f2e6cf'
      ctx.fillText(cityNames[city],246,y,108)
      ctx.fillRect(spot.x-3,spot.y-3,6,6)
      ctx.font='11px system-ui'
      for(const [id,label,line] of [[district,districtNames[district],y+15],[stop,roadNodes[stop].name,y+29]] as const){
        const point=screen(roadNodes[id])
        ctx.fillStyle=gps.destination===id?'#ffd68e':id===stop?'#8cdbdb':'#c1d1cd'
        ctx.fillRect(point.x-2.5,point.y-2.5,5,5)
        ctx.fillText(label,246,line,108)
      }
    }
    ctx.font='12px system-ui'
    for (const id of ['motel','posto','bunker','cabana'] as const) {
      const spot=screen(roadNodes[id])
      ctx.fillStyle=gps.destination===id?'#ffd68e':'#e4d5be'
      ctx.fillRect(spot.x-3,spot.y-3,6,6)
      ctx.fillText(roadNodes[id].name.split(' ')[0]!,12,spot.y+4)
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
      bunker: 'Depois do Posto Pinheiro, pegue o ramal a oeste e use G na porta.',
      pineVillage: 'Pátio da Vila do Pinhal, no trecho de Blackwood.',
      waterVillage: 'Pátio da Vila das Águas, a leste da Pousada do Lago.',
      foundry: 'Pátio das chaminés, junto à Garagem do Trilho.',
      motel: 'Entre na recepção para passar a noite (L).',
      posto: 'Pare no pátio e use E para abastecer. Entre na loja para negociar.',
      mercado: 'Comércio de suprimentos (L).',
      pousada: 'Descanso e mudança de horário (L).',
      garagem: 'Combustível e reparo no pátio (L). Loja (L) e bancada (P) dentro da garagem.',
    }
    status.textContent = destination ? (length ? `${destination} · ${Math.round(length)} m pela rota` : `Chegada a ${destination}`)
      : 'Percurso local de Blackwood selecionado.'
    if (gps.remaining.some(byRidge)) status.textContent += ' · Estrada da Serra'
    if (gps.destination && ['pineVillage','waterVillage','foundry'].includes(gps.destination)) status.textContent += ' · Pare no pátio e use E para abastecer ou reparar.'
    if (gps.destination && gps.destination in hints) status.textContent += ' · ' + hints[gps.destination as keyof typeof hints]
  }

  function updateSelection() {
    cue('gps')
    const origin = position()
    gps.select(isDestination(selection.value) ? selection.value : undefined, route.value==='dirt', origin, route.value==='ridge')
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
  route.addEventListener('change', updateSelection, listeners)

  return {
    gps,
    show,
    choose(destination: Destination | undefined, useDirt: boolean) {
      selection.value = destination ?? ''
      route.value = useDirt ? 'dirt' : 'fast'
      gps.select(destination, useDirt, position())
    },
    update(z: number) {
      open.disabled = !dialog.open && !usable()
      const city = cityAt(z)
      const label = city ? cityNames[city] : byRidge(position()) ? 'Estrada da Serra' : 'Rodovia 17'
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
