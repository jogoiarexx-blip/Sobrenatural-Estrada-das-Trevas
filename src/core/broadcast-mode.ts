import { broadcastSteps, broadcastTarget, broadcastTitle, frequency, transcript } from '../missions/broadcast'
import type { BroadcastAction } from '../missions/broadcast'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

export function createBroadcastMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, world: {
  room(): string | undefined
  position(): Point
  usable(): boolean
  focus(): void
  follow(): void
}) {
  const dialog = document.querySelector<HTMLDialogElement>('#broadcast-dialog')!
  const action = document.querySelector<HTMLButtonElement>('#broadcast-action')!
  const name = document.querySelector('#broadcast-name')!
  const area = document.querySelector<HTMLElement>('#broadcast-content')!
  const status = document.querySelector('#broadcast-status')!
  const close = document.querySelector<HTMLButtonElement>('#broadcast-close')!
  let busy = false

  function add<T extends keyof HTMLElementTagNameMap>(tag: T, text: string, parent = area) {
    const el = document.createElement(tag)
    el.textContent = text
    parent.append(el)
    return el
  }

  function hide() {
    if (busy) return
    dialog.close()
    world.focus()
  }

  async function save(command: Exclude<BroadcastAction, { step: 'accept' }>) {
    if (busy || !dialog.open || command.room !== broadcastTarget(world.room(), world.position())) return
    busy = close.disabled = true
    area.querySelectorAll('button, input').forEach(el => el.setAttribute('disabled', ''))
    status.textContent = 'Registrando…'
    const result = await campaign.execute(command)
    busy = close.disabled = false
    if (signal.aborted) return
    if (result !== 'applied') {
      status.textContent = 'Registro indisponível. Feche e consulte o diário antes de tentar de novo.'
      return
    }
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'record' }))
    world.follow()
    render(command.room)
    status.textContent = command.step === 'record' ? 'Fita gravada. Próxima parada no GPS • Casa Leal' : 'Caso encerrado • Decisão registrada no diário'
    close.focus()
  }

  function tuner() {
    const panel = add('div', '')
    panel.className = 'radio-panel'
    const label = add('label', 'RECEPTOR   /   FM', panel)
    label.htmlFor = 'fm-tuner'
    const display = add('output', '', panel)
    const dial = add('input', '', panel)
    dial.type = 'range'
    dial.id = label.htmlFor
    dial.min = '880'
    dial.max = '960'
    dial.step = '1'
    dial.value = '906'
    const row = add('div', '', panel)
    const lower = add('button', '− 0,1', row)
    const signalLevel = add('meter', '', row)
    signalLevel.max = 100
    signalLevel.setAttribute('aria-label', 'Intensidade do sinal')
    const raise = add('button', '+ 0,1', row)
    const speech = add('blockquote', '')
    const record = add('button', 'Gravar a transmissão')
    record.onclick = () => void save({ type: 'broadcast', room: 'radio', step: 'record',
      position: { ...world.position() }, dial: dial.valueAsNumber })
    function tune() {
      const gap = Math.abs(frequency - dial.valueAsNumber)
      display.value = (dial.valueAsNumber / 10).toFixed(1).replace('.', ',') + ' MHz'
      dial.setAttribute('aria-valuetext', display.value)
      signalLevel.value = Math.max(2, 100 - gap * 7)
      lower.disabled = dial.value === dial.min
      raise.disabled = dial.value === dial.max
      record.disabled = gap !== 0
      speech.textContent = !gap ? transcript : gap < 4 ? '“… a sirene … a porta …”' : 'Só estática. Mara anotou 91,7 FM.'
      if (!gap) document.dispatchEvent(new CustomEvent('field-cue', { detail: 'emf' }))
    }
    dial.oninput = tune
    lower.onclick = () => { dial.stepDown(); tune() }
    raise.onclick = () => { dial.stepUp(); tune() }
    tune()
  }

  function render(room: 'radio' | 'leal') {
    area.replaceChildren()
    status.textContent = ''
    name.textContent = room === 'radio' ? 'Rádio Aurora' : 'Helena Leal'
    add('small', broadcastTitle.toUpperCase())
    const stage = campaign.state.broadcast
    if (!stage) {
      add('blockquote', room === 'leal' ? 'Mara ouviu uma coisa estranha no rádio do carro. Procure ela na rodovia.' :
        'O livro de turnos termina há três anos. Um recado a lápis diz “Mara ouviu a voz de novo”.')
      add('p', broadcastSteps.offered.goal)
    } else if (room === 'radio') {
      if (stage === 'accepted') tuner()
      else {
        add('blockquote', transcript)
        add('p', broadcastSteps[stage].goal)
      }
    } else if (stage === 'recorded') {
      add('blockquote', 'É a voz dele. Naquela noite eu ouvi a sirene, depois alguém bateu na porta. Papai nunca voltou.')
      const details = add('details', '')
      add('summary', 'Quem mais ouviu as batidas?', details)
      add('p', 'A vizinha também ouviu. Ela disse que era a voz do filho dela. Se a Ordem descobrir o que aconteceu, eu quero saber.', details)
      add('p', 'Helena quer ficar com a fita. Você pode deixar uma cópia com a Ordem. A escolha é permanente.')
      const choose = (step: 'private' | 'archive', text: string) => {
        add('button', text).onclick = () => {
          area.replaceChildren()
          add('small', 'CONFIRMAR DECISÃO')
          add('blockquote', text)
          add('button', 'Confirmar').onclick = () => void save({ type: 'broadcast', room, step, position: { ...world.position() } })
          add('button', 'Voltar à conversa').onclick = () => { if (!busy) render(room) }
          area.querySelector('button')?.focus()
        }
      }
      choose('private', 'Manter a fita em família · +8 em Blackwood')
      choose('archive', 'Enviar cópia à Ordem · +8 com a Ordem')
    } else {
      add('blockquote', stage === 'accepted' ? 'A rádio fica do outro lado da rua. Deixei a mesa ligada. Você pode tentar ouvir meu pai?'
        : stage === 'private' ? 'Obrigada por guardar nosso segredo. Vou ouvir a fita com a minha mãe.'
        : 'A Ordem me ligou. Se a sirene tocar de novo, todos na rua vão saber o que fazer.')
      add('p', broadcastSteps[stage].goal)
    }
  }

  action.addEventListener('click', () => {
    const room = broadcastTarget(world.room(), world.position())
    if (!room || !world.usable() || !campaign.ready || dialog.open) return
    world.focus()
    render(room)
    dialog.showModal()
    area.querySelector('input')?.focus()
  }, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })
  signal.addEventListener('abort', () => { dialog.close(); area.replaceChildren(); action.hidden = true }, { once: true })
  return () => {
    const room = broadcastTarget(world.room(), world.position())
    action.hidden = !room
    if (!room) return
    action.disabled = !campaign.ready || !world.usable()
    const text = room === 'leal' ? 'Falar com Helena' : campaign.state.broadcast === 'accepted' ? 'Sintonizar rádio' : 'Examinar a mesa'
    if (action.textContent !== text) action.textContent = text
  }
}
