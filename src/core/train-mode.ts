import { galleryGoals, galleryHas, galleryNotes, galleryTarget, galleryTitle, tapes } from '../missions/gallery'
import type { GalleryAction, GallerySite } from '../missions/gallery'
import { records, trainNotes, trainSteps, trainTarget, trainTitle } from '../missions/last-train'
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
  followGallery(): void
}) {
  const dialog = document.querySelector<HTMLDialogElement>('#train-dialog')!
  const action = document.querySelector<HTMLButtonElement>('#train-action')!
  const close = document.querySelector<HTMLButtonElement>('#train-close')!
  const status = document.querySelector('#train-status')!
  const area = document.querySelector<HTMLElement>('#train-content')!
  const title = document.querySelector('#train-title')!
  let busy = false
  const sounds: number[] = []
  function stopTape() {
    for (const timer of sounds) window.clearTimeout(timer)
    sounds.length = 0
  }
  function playTape(knocks: number, ascending: boolean) {
    stopTape()
    const cues = [...Array<string>(knocks).fill('rail'), ...(ascending ? ['Grave', 'Agudo'] : ['Agudo', 'Grave'])]
    cues.forEach((detail, i) => sounds.push(window.setTimeout(() => {
      document.dispatchEvent(new CustomEvent('field-cue', { detail }))
    }, i * 380)))
  }
  const gallery = () => galleryTarget(world.room(), world.position())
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
    stopTape()
    dialog.close()
    world.focus()
  }
  async function save(command: TrainAction | GalleryAction) {
    if (!dialog.open || busy || command.room !== world.room()) return
    if (command.type === 'gallery' ? command.site !== gallery() : command.stage !== target()) return
    stopTape()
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
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'record' }))
    area.replaceChildren()
    if (command.type === 'gallery') {
      world.followGallery()
      add('small', command.site === 'desk' ? 'CASO ENCERRADO   /   GALERIA DO ECO' : 'PISTA REGISTRADA')
      add('blockquote', galleryNotes[command.site])
      status.textContent = galleryGoals[campaign.state.gallery!]
      if (command.site === 'desk' && campaign.state.season?.step === 5)
        add('p', 'Gravação identificada. Volte ao pátio do Arquivo da Mina para o resgate.')
      close.focus()
      return
    }
    world.follow()
    add('small', command.stage === 'closed' ? 'CASO ENCERRADO   /   RAVEN FALLS' : 'PISTA REGISTRADA')
    add('blockquote', trainNotes[command.stage])
    status.textContent = trainSteps[command.stage].goal
    if (command.stage === 'closed' && campaign.state.season?.step === 5)
      add('p', 'A folha de ponto já consta no capítulo 5. Continue a busca no pátio da mina.')
    close.focus()
  }
  function renderGallery(site: GallerySite) {
    const stage = campaign.state.gallery
    const command = { type: 'gallery', room: world.room()!, position: { ...world.position() }, site } as const
    area.replaceChildren()
    status.textContent = galleryGoals[stage ?? 'offered']
    if (site !== 'desk') {
      add('small', site === 'cart' ? 'RAMAL 08   /   FREIO DO VAGONETE' : 'LINHA DE RETORNO   /   SINAL AZUL')
      add('blockquote', galleryNotes[site])
      if (galleryHas(stage, site)) add('p', 'Já consta nos registros da galeria.')
      else add('button', 'Registrar pista').onclick = () => void save(command)
      return
    }
    const id = speaker()
    const greeting = id === 'nara' ? 'Separei as fitas pelo som do sino. A voz é igual nas três.'
      : id === 'ivo' ? 'O último carro voltou sozinho. Eu estava aqui quando o freio bateu.'
      : 'Deixamos as fitas na mesa. O freio e o sino entregam qual delas veio do fundo da mina.'
    add('small', id ? staff[id].name.toUpperCase() + '   /   ' + staff[id].role : 'LIVRO DE PLANTÃO   /   NARA E IVO')
    add('p', greeting)
    if (stage === 'resolved') { add('blockquote', galleryNotes.desk); return }
    if (stage !== 'both') return
    add('blockquote', 'O freio bateu duas vezes. O sino grave tocou antes do agudo.')
    add('p', 'Qual fita veio do fundo da mina? Selecione uma para ouvir o sinal e conferir a transcrição.')
    const files = add('div', '')
    files.className = 'gallery-tapes'
    const confirm = add('button', 'Identificar gravação')
    confirm.disabled = true
    let selected: typeof tapes[number] | undefined
    for (const tape of tapes) {
      const button = add('button', '', files)
      button.setAttribute('aria-pressed', 'false')
      const rhythm = tape.knocks === 1 ? 'Uma pancada' : 'Duas pancadas'
      const bells = tape.ascending ? 'Grave → Agudo' : 'Agudo → Grave'
      add('strong', 'Fita ' + tape.id, button)
      add('span', rhythm, button)
      add('span', bells, button)
      button.onclick = () => {
        selected = tape
        for (const b of files.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button))
        confirm.disabled = false
        playTape(tape.knocks, tape.ascending)
        status.textContent = 'Fita ' + tape.id + ' · ' + rhythm + ' · ' + bells
      }
    }
    confirm.onclick = () => {
      if (!selected) return
      if (selected.id !== 'B') {
        status.textContent = selected.knocks !== 2 ? 'Falta uma pancada do freio. Confira o vagonete.' :
          'A ordem dos sinos está invertida. Confira o painel.'
        return
      }
      void save({ ...command, tape: selected.id })
    }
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
    const site = gallery()
    if ((!place && !site) || !world.usable() || !campaign.ready || dialog.open) return
    world.focus()
    title.textContent = site ? galleryTitle : trainTitle
    if (site) renderGallery(site)
    else if (place) render(place)
    dialog.showModal()
    dialog.scrollTop = 0
  }, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })
  signal.addEventListener('abort', () => { stopTape(); dialog.close(); action.hidden = true; area.replaceChildren() }, { once: true })
  return () => {
    const place = target()
    const site = gallery()
    const hidden = !place && !site
    if (action.hidden !== hidden) action.hidden = hidden
    if (hidden) return
    action.disabled = !campaign.ready || !world.usable() || campaign.busy
    const id = speaker()
    const label = site === 'cart' ? 'Examinar vagonete' : site === 'panel' ? 'Ler painel de sinais' :
      site === 'desk' ? id ? 'Falar com ' + staff[id].name : 'Ouvir as fitas' :
      place === 'card' ? 'Consultar fichário' : id ? 'Falar com ' + staff[id].name :
      place === 'ticket' ? 'Examinar bilhete' : 'Examinar gravador'
    if (action.textContent !== label) action.textContent = label
  }
}
