import { hunterIds, hunters, isHunterId } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { isOrder } from '../ai/companions'
import type { Order } from '../ai/companions'

export function createTeamHud(exploration: Exploration, signal: AbortSignal, order: (id: HunterId, command: Order) => void) {
  const panel = document.querySelector<HTMLDetailsElement>('#team-menu')!
  const target = document.querySelector<HTMLSelectElement>('#team-target')!
  const drill = document.querySelector<HTMLButtonElement>('#team-drill')!
  const rescue = document.querySelector<HTMLButtonElement>('#team-rescue')!
  const roster = document.querySelector<HTMLElement>('#team-hud')!
  const announcement = document.querySelector<HTMLElement>('#team-message')!
  const rows = new Map(hunterIds.map(id => {
    const row = document.createElement('li')
    const label = document.createElement('span')
    label.className = 'roster-label'
    const meter = document.createElement('meter')
    meter.max = 100
    meter.setAttribute('aria-label', `Vida de ${hunters[id].name}`)
    meter.hidden = !document.body.classList.contains('campaign-ui')
    row.append(label, meter)
    roster.querySelector('ul')!.append(row)
    return [id, { row, label, meter }]
  }))
  panel.hidden = false
  roster.hidden = false
  panel.querySelectorAll<HTMLButtonElement>('[data-order]').forEach(button => {
    button.addEventListener('click', () => {
      const command = button.dataset.order ?? ''
      if (!isOrder(command)) return
      const selected = target.value
      for (const id of hunterIds) {
        if (id !== exploration.activeId && (selected === 'all' || selected === id)) order(id, command)
      }
      panel.open = false
    }, { signal })
  })
  return {
    drill,
    rescue,
    close() { panel.open = false },
    selectedTarget() { return isHunterId(target.value) ? target.value : undefined },
    message(text: string) { announcement.textContent = text },
    update(activity: (id: HunterId) => string, canDrill: boolean, canRescue: boolean) {
      for (const [id, { row, label, meter }] of rows) {
        const hp = exploration.states[id].hp
        const text = `${hunters[id].name} · ${hp} PV · ${id === exploration.activeId ? 'Ativo' : activity(id)}`
        if (label.textContent !== text) label.textContent = text
        if (meter.value !== hp) meter.value = hp
        row.dataset.active = String(id === exploration.activeId)
        row.dataset.downed = String(hp <= 0)
      }
      for (const option of target.options) option.disabled = option.value === exploration.activeId
      if (target.value === exploration.activeId) target.value = 'all'
      drill.disabled = !canDrill
      rescue.hidden = !canRescue
    },
  }
}
