import { relays } from '../world/environment/relays'
import { ending, opening, scenes } from '../missions/season'
import { distance } from '../hunts/catalog'
import type { Point } from '../world/training-ground'
import type { Destination } from '../world/region/roads'
import type { createCampaignMode } from './campaign-mode'

export function createSeasonMode(campaign: ReturnType<typeof createCampaignMode>, signal: AbortSignal, world: {
  usable(): boolean
  point(): Point | undefined
  route(id: Destination): void
  focus(): void
}) {
  const launch = document.querySelector<HTMLButtonElement>('#season-open')!
  const card = document.querySelector<HTMLDetailsElement>('#chapter-card')!
  const title = document.querySelector('#chapter-title')!
  const goal = document.querySelector<HTMLButtonElement>('#chapter-goal')!
  card.open = window.innerWidth > 700 && window.innerHeight > 510
  goal.addEventListener('click', open, { signal })
  const dialog = document.querySelector<HTMLDialogElement>('#season-dialog')!
  const content = document.querySelector<HTMLElement>('#season-content')!
  function add<T extends keyof HTMLElementTagNameMap>(tag: T, label: string) {
    const element = document.createElement(tag)
    element.textContent = label
    content.append(element)
    return element
  }
  function render(error = '') {
    content.replaceChildren()
    const state = campaign.state
    const s = state.season ?? opening
    const scene = scenes[s.step]
    const stage = state.relay ?? 0
    const relay = relays[stage]
    const log = add('details', '')
    const summary = document.createElement('summary')
    summary.textContent = `Caso opcional • Frequência perdida (${stage}/3)`
    log.append(summary)
    const note = document.createElement('p')
    note.textContent = relay ? `Entre 20h e 5h30, pare junto à torre ${relay.area}, na margem oeste da Rodovia 17. Use H a até 7 m.` : 'Transmissão encerrada. Peças recolhidas.'
    log.append(note)
    for (const entry of relays.slice(0, stage)) {
      const line = document.createElement('p')
      line.textContent = entry.message
      log.append(line)
    }
    if (!scene) {
      add('h3', 'Epílogo • O mapa dos selos')
      add('p', ending(s))
      add('p', 'A primeira temporada terminou. A estrada continua aberta para contratos, operações e exploração.')
      return
    }
    add('small', 'TEMPORADA 01   /   CASO 0' + scene.chapter + ' DE 07')
    add('h3', scene.title)
    add('blockquote', scene.line)
    const done = scene.fixed && state.fixedPaid.includes(scene.fixed)
    const reserved = scene.fixed && !done && state.phase === 'accepted' && campaign.offer.anchor === scene.fixed
    add('p', done ? 'Caçada registrada no diário. Confirme o relato para seguir.' : reserved
      ? 'O contrato ativo ocupa esta área. Conclua-o antes de voltar ao caso fixo.' : scene.goal)
    const position = world.point()
    const target = scene.at ?? scene.hunt?.start
    if (position && target) add('p', Math.round(distance(position, target)) + ' m até o local')
    if (scene.hunt) add('p', 'Vestígios • ' + ((s.clues & 1) + (s.clues >> 1)) + ' de 2')
    if (!done && (!scene.choices || scene.fixed)) {
      add('button', 'Marcar no GPS').onclick = () => { world.route(scene.gps); dialog.close() }
    }
    if (done || (!scene.fixed && !scene.hunt && (!scene.at || position && distance(position, scene.at) <= 6))) {
      if (scene.choices) add('p', 'Esta decisão é permanente e influencia o final.')
      for (const [choice, label] of scene.choices ?? [['', scene.at ? 'Recolher pista' : 'Confirmar relato'] as const]) {
        add('button', label).onclick = async () => {
          content.querySelectorAll('button').forEach(button => { button.disabled = true })
          const result = await campaign.execute({ type: 'story', action: { kind: 'report', step: s.step, position, choice } })
          if (!signal.aborted) render(result === 'failed' ? 'Não foi possível registrar. Tente novamente.' : '')
        }
      }
    }
    if (error) add('p', error)
  }
  function open() {
    if (!world.usable() || !campaign.ready) return
    render()
    dialog.showModal()
  }
  launch.hidden = false
  launch.addEventListener('click', open, { signal })
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close(), { signal })
  dialog.addEventListener('close', world.focus, { signal })
  signal.addEventListener('abort', () => { dialog.close(); launch.hidden = true; content.replaceChildren() }, { once: true })
  return { open, update() {
    const stage = campaign.state.season ?? opening
    const scene = scenes[stage.step]
    const point = world.point()
    const atClue = scene?.at && point && distance(point, scene.at) <= 6
    const report = scene?.fixed ? campaign.state.fixedPaid.includes(scene.fixed) : scene?.choices
    const text = atClue ? 'Recolher pista (N)' : report ? 'Relato (N)' : scene ? 'Temporada · ' + scene.chapter + '/7' : 'Epílogo'
    const name = scene ? scene.title : 'Epílogo'
    const hint = atClue ? 'Recolher pista · N' : report ? 'Abrir relato · N' :
      stage.step === 0 ? 'Procure o boletim no Motel Alvorada · N' : 'Ver objetivo da temporada · N'
    if (title.textContent !== name) title.textContent = name
    if (goal.textContent !== hint) goal.textContent = hint
    card.hidden = !campaign.ready || !world.usable()
    if (launch.textContent !== text) launch.textContent = text
    launch.disabled = !campaign.ready || !world.usable()
  } }
}
