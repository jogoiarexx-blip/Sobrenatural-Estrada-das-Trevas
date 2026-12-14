import { records, trainNotes, trainSteps, trainTarget } from '../missions/last-train'
import type { TrainAction, TrainStage } from '../missions/last-train'
import { atDesk, staff } from '../world/region/roster'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

export function createTrainMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, world: {
  room(): string | undefined
  position(): Point
  usable(): boolean
  minute(): number
  focus(): void
  follow(): void
}) {
  const dialog = document.querySelector<HTMLDialogElement>('#train-dialog')!
  const action = document.querySelector<HTMLButtonElement>('#train-action')!
  const close = document.querySelector<HTMLButtonElement>('#train-close')!
  const status = document.querySelector('#train-status')!
  const area = document.querySelector<HTMLElement>('#train-content')!
  let busy = false
  const target = () => trainTarget(world.room(), world.position())
  const speaker = () => atDesk(world.room(), world.minute())

  function add<T extends keyof HTMLElementTagNameMap>(tag: T, label: string, parent = area) {
    const element = document.createElement(tag)
    element.textContent = label
    parent.append(element)
    return element
  }
  function hide() {
    if (busy) return
    dialog.close()
    world.focus()
  }
  async function save(command: TrainAction) {
    if (!dialog.open || busy || command.stage !== target() || command.room !== world.room()) return
    busy = close.disabled = true
    area.querySelectorAll('button').forEach(b => { b.disabled = true })
    status.textContent = 'Registrando…'
    const result = await campaign.execute(command)
    busy = close.disabled = false
    if (signal.aborted) return
    if (result !== 'applied') {
      status.textContent = 'Registro indisponível. Feche e tente de novo.'
      close.focus()
      return
    }
    world.follow()
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'record' }))
    area.replaceChildren()
    add('small', command.stage === 'closed' ? 'CASO ENCERRADO   /   RAVEN FALLS' : 'PISTA REGISTRADA')
    add('blockquote', trainNotes[command.stage])
    status.textContent = trainSteps[command.stage].goal
    if (command.stage === 'closed' && campaign.state.season?.step === 5)
      add('p', 'A folha de ponto já consta no capítulo 5. Continue a busca no pátio da mina.')
    close.focus()
  }
  function render(place: TrainStage) {
    const { train, season } = campaign.state
    const base = { type: 'train', room: world.room()!, position: { ...world.position() } } as const
    const id = speaker()
    area.replaceChildren()
    status.textContent = ''
    if (place !== 'card') {
      const clerk = staff[place === 'ticket' ? 'lia' : 'bento']
      add('small', id ? clerk.name.toUpperCase() + '   /   ' + clerk.role : 'PLANTÃO   /   ' + clerk.hours)
      if (id) {
        const extra = add('details', '')
        add('summary', id === 'lia' ? 'Por que o trem parou de circular?' : 'O que aconteceu no turno da noite?', extra)
        add('p', id === 'lia'
          ? 'Fecharam a galeria há onze anos. Desde então alguém vem aqui de madrugada devolver um bilhete ainda quente.'
          : 'Os relógios pararam. Uma voz chamou primeiro os homens da lista, depois começou a chamar os filhos deles.', extra)
      } else add('p', 'O balcão está vazio. Há uma anotação de ' + clerk.name + ' junto ao livro de turnos.')
    }
    if (place === 'ticket') {
      add('p', train === 'closed' ? 'As famílias vieram buscar os nomes. Hoje a plataforma ficou em silêncio.' :
        season?.moon === 'freed' ? 'Davi deixou um bilhete aqui. Disse que você saberia o que fazer com ele.' :
          'Dois passageiros sumiram. No arquivo há um fichário com o horário de cada vagão.')
      add('blockquote', trainNotes.ticket)
      if (!train) add('button', 'Guardar bilhete').onclick = () => void save({ ...base, stage: 'ticket' })
      else status.textContent = trainSteps[train].goal
    } else if (place === 'card') {
      add('small', 'ARQUIVO DA MINA   /   FICHÁRIO')
      if (!train) { add('p', trainSteps.offered.goal); return }
      if (train !== 'ticket') { add('blockquote', trainNotes.card); status.textContent = trainSteps[train].goal; return }
      add('p', 'Qual ficha corresponde ao bilhete da estação? Confira os dois dados.')
      add('blockquote', trainNotes.ticket)
      const files = add('div', '')
      files.className = 'train-files'
      for (const record of records) {
        const button = add('button', '', files)
        add('strong', 'Ficha ' + record.id, button)
        add('span', 'Carro ' + record.coach + ' · ' + record.time, button)
        add('span', record.line, button)
        button.onclick = () => {
          if (record.id !== '31') {
            status.textContent = record.coach === '03' ? 'O carro confere, mas o horário é outro.' : 'Mesmo horário, outro carro.'
            return
          }
          void save({ ...base, stage: 'card', file: record.id })
        }
      }
    } else if (train === 'card') {
      add('blockquote', trainNotes.card)
      add('p', 'Uma voz pede que a galeria seja fechada. A data na fita é de ontem. Ao copiar a gravação, a equipe entrega a lista às famílias e ganha até 6 pontos de reputação em Raven Falls.')
      add('button', 'Copiar gravação e entregar lista').onclick = () => void save({ ...base, stage: 'closed' })
    } else {
      if (train === 'closed') add('blockquote', trainNotes.closed)
      else add('p', 'O gravador está ligado. Encontre a folha de ponto antes de copiar a fita.')
      status.textContent = trainSteps[train ?? 'offered'].goal
    }
  }
  action.addEventListener('click', () => {
    const place = target()
    if (!place || !world.usable() || !campaign.ready || dialog.open) return
    world.focus()
    render(place)
    dialog.showModal()
  }, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })
  signal.addEventListener('abort', () => { dialog.close(); action.hidden = true; area.replaceChildren() }, { once: true })
  return () => {
    const place = target()
    if (action.hidden !== !place) action.hidden = !place
    if (!place) return
    action.disabled = !campaign.ready || !world.usable() || campaign.busy
    const id = speaker()
    const label = place === 'card' ? 'Consultar fichário' : id ? 'Falar com ' + staff[id].name :
      place === 'ticket' ? 'Examinar bilhete' : 'Examinar gravador'
    if (action.textContent !== label) action.textContent = label
  }
}
