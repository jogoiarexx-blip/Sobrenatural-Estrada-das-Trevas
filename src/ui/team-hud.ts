import { cue } from '../audio/effects'
import { hunterIds, hunters, isHunterId } from '../characters/exploration'
import type { Exploration, HunterId } from '../characters/exploration'
import { hunterPortrait } from './hunter-portrait'
import { isOrder } from '../ai/companions'
import type { Order } from '../ai/companions'

export function createTeamHud(exploration: Exploration, signal: AbortSignal, order: (id: HunterId, command: Order) => void,
  form: (size: number) => void) {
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
    const name = document.createElement('strong')
    name.textContent = hunters[id].name
    const health = document.createElement('b')
    const role = document.createElement('span')
    label.append(name, ' · ', health, ' · ', role)
    const meter = document.createElement('meter')
    meter.max = 100
    meter.setAttribute('aria-label', `Vida de ${hunters[id].name}`)
    meter.hidden = !document.body.classList.contains('campaign-ui')
    const portrait = document.createElement('span')
    portrait.className = 'portrait ' + id
    portrait.append(hunterPortrait(id))
    portrait.setAttribute('aria-hidden', 'true')
    row.append(portrait, label, meter)
    roster.querySelector('ul')!.append(row)
    return [id, { row, role, health, meter }]
  }))
  const formations = panel.querySelectorAll<HTMLButtonElement>('[data-size]')
  const hint = document.querySelector<HTMLElement>('#formation-hint')!
  const tip = hint.textContent!
  for (const button of formations) button.addEventListener('click', () => {
    form(Number(button.dataset.size))
    panel.open = false
  }, { signal })
  panel.hidden = false
  roster.hidden = false
  const orders = panel.querySelectorAll<HTMLButtonElement>('[data-order]')
  orders.forEach(button => {
    button.addEventListener('click', () => {
      const command = button.dataset.order ?? ''
      if (!isOrder(command)) return
      cue('order')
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
    update(activity: (id: HunterId) => string, canDrill: boolean, canRescue: boolean, reserve: ReadonlySet<HunterId>, blocked: string) {
      if (hint.textContent !== (blocked || tip)) hint.textContent = blocked || tip
      for (const button of formations) {
        button.disabled = !!blocked
        const selected = String(Number(button.dataset.size) === hunterIds.length - reserve.size)
        if (button.getAttribute('aria-pressed') !== selected) button.setAttribute('aria-pressed', selected)
      }
      for (const [id, { row, role, health, meter }] of rows) {
        const hp = exploration.states[id].hp
        const text = id === exploration.activeId ? 'Ativo' : activity(id)
        if (role.textContent !== text) role.textContent = text
        if (health.textContent !== hp + ' PV') health.textContent = hp + ' PV'
        if (meter.value !== hp) {
          meter.value = hp
          meter.setAttribute('aria-valuetext', hp + ' de 100 PV' + (hp <= 0 ? ', incapacitado' : hp <= 30 ? ', vida crítica' : ''))
        }
        const level = hp <= 0 ? 'down' : hp <= 30 ? 'critical' : hp <= 60 ? 'injured' : 'ok'
        const active = String(id === exploration.activeId)
        if (row.dataset.active !== active) row.dataset.active = active
        if (row.dataset.level !== level) {
          row.dataset.downed = String(hp <= 0)
          row.dataset.level = level
        }
        const away = String(reserve.has(id))
        if (row.dataset.reserve !== away) row.dataset.reserve = away
      }
      for (const option of target.options) {
        option.disabled = option.value === exploration.activeId || (isHunterId(option.value) && reserve.has(option.value))
      }
      if (target.selectedOptions[0]?.disabled) target.value = 'all'
      for (const button of orders) button.disabled = reserve.size === 2
      drill.disabled = !canDrill
      rescue.hidden = !canRescue
    },
  }
}
