import type { HunterId } from '../characters/exploration'
import { barClue, bells, inscription, inTune, ledger, moonGoal, moonTarget, moonTitle, notebook, onShift, rescue, sealed, testimony } from '../missions/moon'
import type { Bell, MoonAction, MoonRoom } from '../missions/moon'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

const questions = {
  jim: 'Se era Davi no bar, quem estava no celeiro?',
  sam: 'A voz saiu do celeiro antes ou depois das badaladas?',
  bob: 'O crachá do turno ainda tinha um nome?',
}
const answers = {
  jim: 'Adélia achou só um gravador vazio. Aquela coisa guardava a voz dele. Ele começou a mudar quando chegou ao cemitério.',
  sam: 'Antes. O que estava preso na corrente imitava Davi. Depois do terceiro toque ele saiu daqui com as mãos cobertas de pelos.',
  bob: 'O do pai dele. Está enterrado na Colina há onze anos. Tem uma foto dos dois atrás do balcão.',
}

export function createMoonMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, world: {
  room(): string | undefined
  position(): Point
  usable(): boolean
  minute(): number
  hunter(): HunterId
  focus(): void
  follow(): void
}) {
  const dialog = document.querySelector<HTMLDialogElement>('#moon-dialog')!
  const action = document.querySelector<HTMLButtonElement>('#moon-action')!
  const title = document.querySelector('#moon-name')!
  const area = document.querySelector<HTMLElement>('#moon-content')!
  const status = document.querySelector('#moon-status')!
  const close = document.querySelector<HTMLButtonElement>('#moon-close')!
  const target = () => moonTarget(campaign.state.season, world.room(), world.position())
  let busy = false

  function add<T extends keyof HTMLElementTagNameMap>(tag: T, value: string, parent = area) {
    const el = document.createElement(tag)
    el.textContent = value
    parent.append(el)
    return el
  }
  function detail(label: string, answer: string) {
    const more = add('details', '')
    add('summary', label, more)
    add('p', answer, more)
  }
  function hide() {
    if (busy) return
    dialog.close()
    world.focus()
  }
  async function save(command: MoonAction) {
    if (!dialog.open || busy || command.room !== target()) return
    busy = close.disabled = true
    area.querySelectorAll('button').forEach(b => { b.disabled = true })
    status.textContent = 'Registrando…'
    const result = await campaign.execute({ type: 'story', action: command })
    busy = close.disabled = false
    if (signal.aborted) return
    if (result !== 'applied') {
      status.textContent = 'Não foi possível registrar. Feche o painel e tente de novo.'
      close.focus()
      return
    }
    world.follow()
    document.dispatchEvent(new CustomEvent('field-cue', { detail: 'record' }))
    const season = campaign.state.season!
    if (command.take === 'seal') render('igreja')
    else {
      area.replaceChildren()
      add('small', command.take === 'freed' ? 'CAPÍTULO 04   /   CONCLUÍDO' : 'PISTA REGISTRADA')
      add('blockquote', command.take === 'freed' ? rescue : command.take === 'book' ? notebook : command.take === 'ledger' ? ledger : testimony)
    }
    status.textContent = moonGoal(season)?.goal ?? 'Davi está livre. Próximo capítulo • Sangue na Mina'
    close.focus()
  }

  function puzzle(base: { kind: 'moon'; step: number; room: MoonRoom; position: Point }) {
    const notes: Bell[] = []
    add('p', 'Toque os três sinos na ordem ouvida no bar. Cada sino tem uma altura diferente.')
    detail('Consultar a pista do bar', barClue(campaign.state.season!))
    const panel = add('div', '')
    panel.className = 'bell-keys'
    const sequence = add('output', 'Aguardando o primeiro toque')
    for (const name of bells) {
      add('button', name, panel).onclick = () => {
        if (busy) return
        document.dispatchEvent(new CustomEvent('field-cue', { detail: name }))
        status.textContent = ''
        notes.push(name)
        sequence.textContent = notes.join('   ·   ')
        if (notes.length < 3) return
        if (inTune(notes)) void save({ ...base, take: 'seal', notes: [...notes] })
        else {
          status.textContent = 'O som se perdeu. Recomece pelo sino maior.'
          notes.length = 0
        }
      }
    }
    add('button', 'Recomeçar').onclick = () => {
      notes.length = 0
      status.textContent = ''
      sequence.textContent = 'Aguardando o primeiro toque'
    }
  }

  function render(room: MoonRoom) {
    const s = campaign.state.season!
    const base = { kind: 'moon', step: s.step, room, position: { ...world.position() } } as const
    const minute = world.minute()
    const present = onShift(minute)
    area.replaceChildren()
    status.textContent = ''
    title.textContent = moonTitle
    if (room === 'fazenda') {
      add('small', 'FAZENDA HOLLOWAY   /   CADERNO DE ADÉLIA')
      add('blockquote', notebook)
      if (!s.moon) add('button', 'Guardar a página').onclick = () => void save({ ...base, take: 'book' })
      else add('p', moonGoal(s)!.goal)
    } else if (room === 'bar') {
      add('small', present ? 'BAR DO RIACHO   /   CÉLIA' : 'BAR DO RIACHO   /   LIVRO DE CONTAS')
      if (present) {
        add('blockquote', s.witness === 'guardioes' ? 'Soube que vocês protegeram a menina do motel. Preciso que me escutem.' :
          'A Ordem já veio atrás de um depoimento. Não vou deixar que levem Davi sem conhecer a história toda.')
        const id = world.hunter()
        detail(questions[id], answers[id])
        detail('Onde ouviu o sino?', 'Lá na igreja, atrás das lápides. As três campainhas do altar tocam junto com o sino da torre.')
      } else add('p', 'Célia volta às 10h. Um guardanapo preso ao livro tem três desenhos de sinos.')
      add('blockquote', present ? testimony : ledger)
      if (s.moon === 'book') add('button', present ? 'Registrar depoimento' : 'Copiar o guardanapo').onclick =
        () => void save({ ...base, take: present ? 'witness' : 'ledger', minute })
      else add('p', moonGoal(s)!.goal)
    } else {
      add('small', 'IGREJA DA COLINA   /   CARRILHÃO')
      if (!sealed(s)) return puzzle(base)
      add('blockquote', inscription)
      if (s.clues !== 3) {
        add('p', moonGoal(s)!.goal)
        return
      }
      add('p', 'Os rastros confirmam a transformação. O número no bronze é o mesmo do crachá. Ainda dá tempo de chamar Davi pelo nome.')
      add('button', 'Chamar Davi').onclick = () => {
        area.replaceChildren()
        add('small', 'DECISÃO PERMANENTE')
        add('p', 'Libertar Davi encerra a caçada da Colina e concede até 6 pontos de reputação em Silent Creek. A investigação segue para a mina.')
        add('button', 'Confirmar libertação').onclick = () => void save({ ...base, take: 'freed' })
        const back = add('button', 'Voltar ao altar')
        back.onclick = () => { render(room); area.querySelector('button')?.focus() }
        back.focus()
      }
      add('button', 'Decidir depois').onclick = hide
    }
  }
  action.addEventListener('click', () => {
    const room = target()
    if (!room || !world.usable() || !campaign.ready || dialog.open) return
    world.focus()
    render(room)
    dialog.showModal()
  }, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })
  signal.addEventListener('abort', () => { dialog.close(); area.replaceChildren(); action.hidden = true }, { once: true })
  return () => {
    const room = target()
    if (action.hidden !== !room) action.hidden = !room
    if (!room) return
    action.disabled = !campaign.ready || !world.usable()
    const label = room === 'igreja' ? 'Examinar carrilhão' : room === 'fazenda' ? 'Ler caderno' :
      onShift(world.minute()) ? 'Falar com Célia' : 'Ler livro de contas'
    if (action.textContent !== label) action.textContent = label
  }
}
