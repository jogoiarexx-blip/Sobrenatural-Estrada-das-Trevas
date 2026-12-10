import { hunterIds, hunters, isHunterId } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import { bestiary, speciesIds } from '../investigation/case-file'
import { canUnlock, levelOf, nextLevelXP, perkIds, perkPoints, perks, skillIds, skillOf, skills } from '../progression/progression'
import type { Milestone } from '../progression/progression'
import { applyWorkshop, projectIds, projectTerms, projects, resetCost } from '../progression/workshop'
import type { WorkshopAction } from '../progression/workshop'
import type { Point } from '../world/training-ground'
import { dollars } from './campaign-mode'
import type { createCampaignMode } from './campaign-mode'

interface ProgressionWorld {
  canOpen(): boolean
  canCraft(): boolean
  canImproveCar(): boolean
  atMotel(): boolean
  active(): HunterId
  reset(): void
}

export function createProgressionMode(campaign: ReturnType<typeof createCampaignMode>, world: ProgressionWorld, signal: AbortSignal) {
  const dialog = document.querySelector<HTMLDialogElement>('#progression-dialog')!
  const open = document.querySelector<HTMLButtonElement>('#progression-open')!
  const close = document.querySelector<HTMLButtonElement>('#progression-close')!
  const select = document.querySelector<HTMLSelectElement>('#progression-hunter')!
  const summary = document.querySelector<HTMLElement>('#progression-summary')!
  const stats = document.querySelector<HTMLElement>('#progression-stats')!
  const mastery = document.querySelector<HTMLElement>('#progression-mastery')!
  const perkList = document.querySelector<HTMLElement>('#progression-perks')!
  const workshop = document.querySelector<HTMLElement>('#progression-workshop')!
  const resources = document.querySelector<HTMLElement>('#progression-resources')!
  const status = document.querySelector<HTMLElement>('#progression-status')!
  let selected: HunterId = 'jim'
  let working = false
  const queued = new Map<string, Milestone>()
  let pendingTravel: { type: 'travel'; id: string; actor: HunterId } | undefined
  let retryAfter = 0

  select.replaceChildren(...hunterIds.map(id => new Option(hunters[id].name, id)))

  function button(label: string, action: () => WorkshopAction) {
    const node = document.createElement('button')
    node.type = 'button'
    node.textContent = label
    node.addEventListener('click', () => void apply(action()), { signal })
    return node
  }

  function addRow(parent: HTMLElement, name: string, action?: HTMLElement) {
    const row = document.createElement('li')
    const title = document.createElement('strong')
    const detail = document.createElement('span')
    title.textContent = name
    row.append(title, detail)
    if (action) row.append(action)
    parent.append(row)
    return detail
  }

  const skillRows = skillIds.map(id => ({ id, value: addRow(stats, skills[id]) }))
  const masteryRows = speciesIds.map(id => ({ id, value: addRow(mastery, bestiary[id].name) }))
  const perkRows = perkIds.map(perk => {
    const node = button(`Desbloquear ${perks[perk].name}`, () => ({ kind: 'perk', hunter: selected, perk }))
    return { perk, node, value: addRow(perkList, perks[perk].name, node) }
  })
  const resetPerks = button(`Redistribuir perks · ${dollars(resetCost)}`, () => ({ kind: 'reset', hunter: selected }))
  perkList.after(resetPerks)
  const projectsList = document.createElement('ul')
  workshop.append(projectsList)
  const projectRows = projectIds.map(project => {
    const node = button(projects[project].name, () => ({ kind: 'work', hunter: selected, project }))
    return { project, node, value: addRow(projectsList, projects[project].name, node) }
  })

  function allowed(action: WorkshopAction) {
    if (action.kind === 'reset') return world.atMotel()
    if (action.kind === 'perk') return true
    return action.project === 'grip' ? world.canImproveCar() : world.canCraft()
  }

  function render() {
    const { progression, wallet, economy } = campaign.state
    const hunter = progression.hunters[selected]
    const next = nextLevelXP(hunter)
    summary.textContent = next === null
      ? `Nível 100 · ${perkPoints(hunter)} ponto(s) de perk`
      : `Nível ${levelOf(hunter)} · ${hunter.xp}/${next} XP · ${perkPoints(hunter)} ponto(s) de perk`
    for (const { id, value } of skillRows) value.textContent = String(skillOf(hunter, id))
    for (const { id, value } of masteryRows) value.textContent = `${hunter.mastery[id]}/100`
    for (const { perk, node, value } of perkRows) {
      const owned = hunter.perks.includes(perk)
      const rule = perks[perk]
      value.textContent = owned ? `Ativo. ${rule.detail}` : `${rule.detail} Nível ${rule.level}, ${skills[rule.skill]} ${rule.rank} e ${rule.cost} ponto.`
      node.hidden = owned
      node.disabled = working || !canUnlock(hunter, perk)
    }
    resetPerks.hidden = !world.atMotel()
    resetPerks.disabled = working || !hunter.perks.length || wallet < resetCost
    resources.textContent = `Carteira ${dollars(wallet)} · Componentes ${progression.salvage} · Peças ${economy.bag.tools}`
    for (const { project, node, value } of projectRows) {
      const action = { kind: 'work', hunter: selected, project } as const
      const terms = projectTerms(progression, selected, project)
      if (terms.tier === 2) value.textContent = 'Melhoria 2/2.'
      else {
        const need = [dollars(terms.cost), terms.salvage ? `${terms.salvage} componente(s)` : '', terms.parts ? `${terms.parts} peça(s)` : '']
          .filter(Boolean).join(' · ')
        value.textContent = terms.tier === null ? need : `Nível ${terms.tier}/2 · ${need}`
      }
      node.disabled = working || !allowed(action) || !applyWorkshop(progression, economy, wallet, action)
    }
    select.disabled = working
    close.disabled = working
  }

  async function apply(action: WorkshopAction) {
    if (!dialog.open || working || !allowed(action)) return
    working = true
    status.textContent = 'Registrando…'
    render()
    try {
      const result = await campaign.execute({ type: 'workshop', action })
      if (!signal.aborted) status.textContent = result === 'applied' ? 'Progresso registrado.'
        : result === 'ignored' ? 'Confira o nível, os pontos e os materiais disponíveis.' : 'Gravação indisponível. Tente novamente.'
    } finally {
      working = false
      if (!signal.aborted) render()
    }
  }

  function show() {
    if (!world.canOpen() || dialog.open || !campaign.ready) return
    selected = world.active()
    select.value = selected
    world.reset()
    status.textContent = ''
    render()
    dialog.showModal()
  }
  function hide() {
    if (working) return
    dialog.close()
    world.reset()
  }

  open.hidden = false
  open.addEventListener('click', show, { signal })
  close.addEventListener('click', hide, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); hide() }, { signal })
  select.addEventListener('change', () => {
    if (!isHunterId(select.value)) return
    selected = select.value
    render()
  }, { signal })

  return {
    open: show,
    record(event: Milestone) {
      const visited = campaign.state.progression[event.type] ?? 0
      if (!(visited & (1 << event.index))) {
        const key = `${event.type}-${event.index}`
        if (!queued.has(key)) queued.set(key, event)
      }
    },
    arrive(x: number, z: number, at: Point, driver: HunterId) {
      const state = campaign.state
      if (state.phase !== 'accepted' || state.progression.travelIndex >= state.index ||
          pendingTravel?.id === campaign.offer.id) return
      const destination = campaign.offer.site.start
      const before = (x - destination.x) ** 2 + (z - destination.z) ** 2
      const after = (at.x - destination.x) ** 2 + (at.z - destination.z) ** 2
      if (before > 36 ** 2 && after <= 36 ** 2) {
        pendingTravel = { type: 'travel', id: campaign.offer.id, actor: driver }
      }
    },
    update(now: number, metrics: HTMLElement) {
      open.disabled = !dialog.open && (!world.canOpen() || !campaign.ready)
      const hunter = campaign.state.progression.hunters[world.active()]
      const level = String(levelOf(hunter))
      const xp = String(hunter.xp)
      if (metrics.dataset.level !== level) metrics.dataset.level = level
      if (metrics.dataset.xp !== xp) metrics.dataset.xp = xp
      if ((!queued.size && !pendingTravel) || campaign.busy || !campaign.ready || now < retryAfter) return
      retryAfter = now + 1000
      if (pendingTravel) {
        const action = pendingTravel
        void campaign.dispatch(action).then(saved => {
          if (saved && pendingTravel === action) pendingTravel = undefined
        })
        return
      }
      const events = [...queued.values()]
      void campaign.dispatch({ type: 'milestones', events }).then(saved => {
        if (saved) for (const event of events) queued.delete(`${event.type}-${event.index}`)
      })
    },
    dispose() {
      dialog.close()
      open.hidden = true
      stats.replaceChildren()
      mastery.replaceChildren()
      perkList.replaceChildren()
      projectsList.remove()
      resetPerks.remove()
    },
  }
}
