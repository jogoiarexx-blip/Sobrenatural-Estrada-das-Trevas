import type { HunterId } from '../characters/exploration'
import { bagLimit } from '../economy/market'
import type { Economy } from '../economy/market'
import { award, canUnlock } from './progression'
import type { Progression, Perk } from './progression'

export type Project = 'medkit' | 'tools' | 'pulse' | 'scatter' | 'grip'
export const resetCost = 4000

export type WorkshopAction = { kind: 'reset'; hunter: HunterId } | { kind: 'perk'; hunter: HunterId; perk: Perk } | { kind: 'work'; hunter: HunterId; project: Project }

export const projects = {
  medkit: { name: 'Fabricar kit médico', cost: 2500, salvage: 1, parts: 0 },
  tools: { name: 'Fabricar peças de manutenção', cost: 2100, salvage: 2, parts: 0 },
  pulse: { name: 'Calibrar pistola', cost: 7500, salvage: 0, parts: 1 },
  scatter: { name: 'Calibrar escopeta', cost: 9000, salvage: 0, parts: 1 },
  grip: { name: 'Melhorar a aderência', cost: 15000, salvage: 0, parts: 1 },
} as const
export const projectIds = Object.keys(projects) as Project[]

export function projectTerms(state: Progression, id: HunterId, project: Project) {
  const hunter = state.hunters[id]
  const rule = projects[project]
  const tier = project === 'grip' ? state.grip : project === 'pulse' || project === 'scatter' ? hunter.upgrades[project] : null
  const scale = tier === null ? 1 : tier + 1
  const discount = hunter.perks.includes('thrift') ? 0.9 : 1
  return { tier, cost: Math.round(rule.cost * scale * discount), salvage: rule.salvage, parts: rule.parts * scale }
}

export function applyWorkshop(state: Progression, economy: Economy, wallet: number, action: WorkshopAction) {
  const hunter = state.hunters[action.hunter]
  if (action.kind === 'reset') {
    if (wallet < resetCost || !hunter.perks.length) return
    return {
      progression: { ...state, hunters: { ...state.hunters, [action.hunter]: { ...hunter, perks: [] } } },
      economy: { ...economy, spent: economy.spent + resetCost },
    }
  }
  if (action.kind === 'perk') {
    if (!canUnlock(hunter, action.perk)) return
    const unlocked = { ...hunter, perks: [...hunter.perks, action.perk] }
    return { progression: { ...state, hunters: { ...state.hunters, [action.hunter]: unlocked } }, economy }
  }

  const { project } = action
  const { tier, cost, salvage, parts } = projectTerms(state, action.hunter, project)
  if (wallet < cost || state.salvage < salvage || economy.bag.tools < parts || tier === 2) return
  const bag = { ...economy.bag, tools: economy.bag.tools - parts }
  if (project === 'tools' || project === 'medkit') {
    if (bag[project] >= bagLimit) return
    bag[project] += 1
  }
  let progression = award({ ...state, salvage: state.salvage - salvage }, action.hunter, project === 'grip' ? 'mechanic' : 'craft', 24)
  if (project === 'grip') progression = { ...progression, grip: state.grip + 1 }
  if (project === 'pulse' || project === 'scatter') {
    const trained = progression.hunters[action.hunter]
    const repaired = { ...trained, upgrades: { ...trained.upgrades, [project]: hunter.upgrades[project] + 1 } }
    progression = { ...progression, hunters: { ...progression.hunters, [action.hunter]: repaired } }
  }
  return { progression, economy: { ...economy, bag, spent: economy.spent + cost } }
}
