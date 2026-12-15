import type { PerspectiveCamera } from 'three'
import { exposureDistance, found, hasPair, negativeSite, outcome, plates, tripod } from '../missions/negatives'
import type { Custody, Plate } from '../missions/negatives'
import { interiorOffsetX } from '../world/blackwood/interior-view'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

export function createIrisMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, camera: PerspectiveCamera, world: {
  room(): string | undefined
  position(): Point
  usable(): boolean
  expose(on: boolean): void
  follow(): void
  focus(): void
}) {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>('#iris-' + id)!
  const action = get<HTMLButtonElement>('action')
  const lens = get<HTMLDialogElement>('lens')
  const book = get<HTMLDialogElement>('book')
  const distance = get('distance')
  const ring = get<HTMLInputElement>('focus')
  const shutter = get<HTMLButtonElement>('shutter')
  const prompt = get('status')
  const count = get('count')
  const strip = get('strip')
  const records = get('records')
  const result = get('result')
  const exit = get<HTMLButtonElement>('exit')
  const close = get<HTMLButtonElement>('close')
  const site = () => negativeSite(world.room(), world.position(), campaign.state.negatives)
  const written = (plate: Plate) => Boolean((campaign.state.negatives?.mask ?? 0) & plate.bit)
  let subject: Plate = plates[0]
  let saving = false
  let zoom = 1
  const slots = plates.map((plate, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = (index + 1) + ' · ' + plate.label
    button.addEventListener('click', () => select(plate), { signal })
    strip.append(button)
    return button
  })

  function dial() {
    const focus = ring.valueAsNumber
    const gap = exposureDistance(subject) - focus
    const seen = written(subject)
    const n = campaign.state.negatives
    count.textContent = found(n) + '/2 vestígios'
    distance.textContent = focus.toFixed(1).replace('.', ',') + ' m'
    lens.dataset.sharp = String(!gap)
    document.body.style.setProperty('--iris-miss', Math.min(4, Math.abs(gap) * 1.7) + 'px')
    world.expose(!gap)
    shutter.disabled = saving || !!gap || seen || !!n?.custody
    shutter.textContent = seen ? 'Registrada' : 'Fotografar · E'
    const message = gap ? (gap > 0 ? 'Aumente a distância de foco.' : 'Diminua a distância de foco.')
      : 'Em foco. Fotografe para revelar a imagem.'
    prompt.textContent = seen ? subject.note : n?.custody ? 'Álbum encerrado.' : message
    for (const [i, plate] of plates.entries()) {
      slots[i]!.setAttribute('aria-pressed', String(subject === plate))
      slots[i]!.textContent = (i + 1) + ' · ' + plate.label + (written(plate) ? ' ✓' : '')
      slots[i]!.disabled = saving
    }
  }

  function select(plate: Plate) {
    if (saving) return
    subject = plate
    if (written(plate)) ring.valueAsNumber = exposureDistance(plate)
    dial()
    ring.focus()
  }

  function busy(value: boolean) {
    saving = value
    exit.disabled = close.disabled = ring.disabled = value
    if (lens.open) dial()
    for (const button of records.querySelectorAll('button')) button.disabled = value
  }

  async function expose() {
    if (saving || !lens.open || shutter.disabled || site() !== 'camera') return
    busy(true)
    const response = await campaign.execute({ type: 'negatives', kind: 'expose', room: 'iris',
      position: { ...world.position() }, subject: subject.id, focus: ring.valueAsNumber })
    if (signal.aborted) return
    busy(false)
    if (response !== 'applied') {
      prompt.textContent = 'A chapa não foi registrada. Tente de novo.'
      return
    }
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'shutter' }))
    world.follow()
    const n = campaign.state.negatives
    prompt.textContent = subject.note + (hasPair(n) ? ' Saia do visor e leve as chapas à igreja.' : ' · ' + found(n) + '/2')
    ring.focus()
  }

  function leave() {
    if (saving || (!lens.open && !book.open)) return
    if (lens.open) {
      world.expose(false)
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      lens.close()
      document.body.classList.remove('iris-open')
      document.body.style.removeProperty('--iris-miss')
    }
    if (book.open) book.close()
    world.focus()
  }

  function paragraph(text: string) {
    const p = document.createElement('p')
    p.textContent = text
    records.append(p)
  }
  function option(label: string, run: () => void) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.onclick = run
    records.append(button)
    return button
  }
  async function deliver(recipient: Custody) {
    if (saving || !book.open || site() !== 'book') return
    busy(true)
    const response = await campaign.execute({ type: 'negatives', kind: 'deliver', room: 'igreja',
      position: { ...world.position() }, recipient })
    if (signal.aborted) return
    busy(false)
    if (response !== 'applied') {
      result.textContent = 'Não foi possível registrar a entrega. Tente novamente.'
      return
    }
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'record' }))
    world.follow()
    ledger()
    close.focus()
  }
  function preview(choice: Custody) {
    records.replaceChildren()
    paragraph(choice === 'parish' ? 'Elias pede que ninguém veja o rosto dele. O arquivo ficará lacrado. Até +4 de reputação em Silent Creek.' :
      'Inês poderá cruzar os negativos com outras ocorrências. O nome de Elias entrará no arquivo do Véu. Até +4 com a Sociedade do Véu.')
    paragraph('Esta decisão é permanente e independe da escolha sobre o mapa dos selos.')
    option('Confirmar entrega', () => void deliver(choice))
    option('Voltar ao livro', () => { ledger(); close.focus() }).focus()
  }
  function ledger() {
    const n = campaign.state.negatives
    records.replaceChildren()
    result.textContent = ''
    if (n?.custody) {
      paragraph(outcome[n.custody])
      result.textContent = 'Caso encerrado · O negativo da colina' +
        (campaign.state.season?.step === 6 ? '. Volte ao pátio para proteger o hospedeiro.' : '')
      return
    }
    paragraph('“Tirei o badalo há onze anos. Quando o sino toca, a voz sai de mim.” — Elias')
    if (campaign.state.gallery === 'resolved') paragraph('Bob — A mesma voz da fita. Naquela noite eu estava a quilômetros da mina.')
    paragraph('Quem deve guardar as duas chapas?')
    option('Lacrar na paróquia', () => preview('parish'))
    option('Enviar a Inês Vale', () => preview('veil'))
  }

  action.addEventListener('click', () => {
    if (!world.usable() || !campaign.ready || campaign.busy || lens.open || book.open) return
    const location = site()
    if (location === 'camera') {
      zoom = camera.zoom
      ring.value = '3'
      document.body.classList.add('iris-open')
      lens.showModal()
      select(plates.find(p => p.id !== 'bust' && !written(p)) ?? plates[0])
    } else if (location === 'book') {
      ledger()
      book.showModal()
    }
  }, { signal })
  for (const button of [exit, close]) button.addEventListener('click', leave, { signal })
  for (const dialog of [lens, book]) dialog.addEventListener('cancel', event => {
    event.preventDefault()
    leave()
  }, { signal })
  shutter.addEventListener('click', () => void expose(), { signal })
  ring.addEventListener('input', dial, { signal })
  lens.addEventListener('wheel', event => {
    event.preventDefault()
    if (saving || !event.deltaY) return
    if (event.deltaY > 0) ring.stepDown()
    else ring.stepUp()
    dial()
  }, { signal, passive: false })
  lens.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || saving) return
    if (event.code === 'KeyE' || event.code === 'KeyX') {
      event.preventDefault()
      if (!event.repeat) void expose()
    } else if (['1', '2', '3'].includes(event.key)) {
      event.preventDefault()
      select(plates[Number(event.key) - 1]!)
    }
  }, { signal })
  signal.addEventListener('abort', () => {
    saving = false
    leave()
    strip.replaceChildren()
    records.replaceChildren()
    action.hidden = true
  }, { once: true })

  return {
    frame() {
      if (!lens.open) return false
      camera.position.set(interiorOffsetX, tripod.height, tripod.lensZ)
      camera.lookAt(interiorOffsetX + subject.x, 1.67, subject.z)
      const target = exposureDistance(subject) * .285
      if (camera.zoom !== target) {
        camera.zoom = target
        camera.updateProjectionMatrix()
      }
      return true
    },
    update() {
      const location = site()
      const n = campaign.state.negatives
      const hide = !location || (location === 'camera' && !!n?.custody)
      if (action.hidden !== hide) action.hidden = hide
      if (hide) return
      action.disabled = !campaign.ready || !world.usable() || campaign.busy
      const label = location === 'camera' ? 'Usar câmera do tripé' : n?.custody ? 'Reler o livro' : 'Entregar os negativos'
      if (action.textContent !== label) action.textContent = label
    },
  }
}
