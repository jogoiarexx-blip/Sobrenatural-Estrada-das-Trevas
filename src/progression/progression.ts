import { hunterIds, isHunterId } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import { speciesIds } from '../investigation/case-file'
import type { SpeciesId } from '../investigation/case-file'

export const skills = {
  drive: 'Direção', pulse: 'Pistola', scatter: 'Escopeta', melee: 'Corpo a corpo',
  stamina: 'Resistência', investigate: 'Investigação', occult: 'Ocultismo',
  mechanic: 'Mecânica', craft: 'Fabricação', hunt: 'Caçada',
} as const
export type Skill = keyof typeof skills
export const skillIds = Object.keys(skills) as Skill[]

const affinities: Record<HunterId, readonly number[]> = {
  jim: [90, 85, 85, 85, 75, 45, 35, 60, 60, 70],
  sam: [60, 50, 50, 50, 60, 95, 90, 40, 40, 80],
  bob: [75, 70, 70, 70, 95, 80, 75, 95, 95, 95],
}
const affinity = (id: HunterId, skill: Skill) => affinities[id][skillIds.indexOf(skill)]!
export const perks = {
  reload: { name: 'Recarga ágil', skill: 'pulse', rank: 15, level: 2, cost: 1, detail: 'Recarga da pistola 15% mais rápida em caçadas.' },
  dodge: { name: 'Passo firme', skill: 'stamina', rank: 15, level: 2, cost: 1, detail: 'Esquivas em caçadas custam 4 pontos a menos de fôlego.' },
  rite: { name: 'Ritual concentrado', skill: 'occult', rank: 16, level: 2, cost: 1, detail: 'Banimento 12% mais curto e contenção do fantasma mais longa.' },
  thrift: { name: 'Bancada econômica', skill: 'craft', rank: 18, level: 2, cost: 1, detail: 'Reduz em 10% a taxa em dinheiro da bancada.' },
} as const
export type Perk = keyof typeof perks
export const perkIds = Object.keys(perks) as Perk[]

export interface HunterProgress {
  xp: number
  skillXP: Record<Skill, number>
  mastery: Record<SpeciesId, number>
  perks: Perk[]
  upgrades: { pulse: number; scatter: number }
}
export interface Progression {
  hunters: Record<HunterId, HunterProgress>
  route: number
  regionalRoute?: number
  journal: number
  travelIndex: number
  salvage: number
  grip: number
}

export type HuntUse = 'pulse' | 'scatter' | 'melee' | 'stamina' | 'occult'
export type HuntActivity = { lead: HunterId; uses: Partial<Record<HunterId, Partial<Record<HuntUse, number>>>> }
export type Milestone = { type: 'route' | 'regionalRoute' | 'journal'; index: number; hunter: HunterId }

function keyed<K extends string, V>(keys: readonly K[], value: (key: K) => V) {
  return Object.fromEntries(keys.map(key => [key, value(key)])) as Record<K, V>
}

function curve(cost: (rank: number) => number) {
  const totals = [0]
  for (let rank = 0; rank < 100; rank += 1) totals.push(totals[rank]! + cost(rank))
  return totals
}
const levels = curve(rank => Math.round(100 + 35 * rank ** 1.25))
const skillRanks = curve(rank => 20 + 3 * rank)
function rankFrom(total: number, thresholds: readonly number[]) {
  let low = 0
  let high = 100
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (thresholds[middle]! <= total) low = middle
    else high = middle - 1
  }
  return low
}

export const levelOf = (hunter: HunterProgress) => Math.min(100, 1 + rankFrom(hunter.xp, levels))
export const nextLevelXP = (hunter: HunterProgress) => levelOf(hunter) === 100 ? null : levels[levelOf(hunter)]!
export const skillOf = (hunter: HunterProgress, skill: Skill) => rankFrom(hunter.skillXP[skill], skillRanks)
export const perkPoints = (hunter: HunterProgress) => levelOf(hunter) - 1 - hunter.perks.reduce((spent, perk) => spent + perks[perk].cost, 0)
const initialSkill = (id: HunterId, skill: Skill) => 5 + Math.floor(affinity(id, skill) / 5)

export function canUnlock(hunter: HunterProgress, perk: Perk) {
  const rule = perks[perk]
  return !hunter.perks.includes(perk) && levelOf(hunter) >= rule.level &&
    skillOf(hunter, rule.skill) >= rule.rank && perkPoints(hunter) >= rule.cost
}

export function newProgression(): Progression {
  return {
    hunters: keyed(hunterIds, id => ({
      xp: 0, skillXP: keyed(skillIds, skill => skillRanks[initialSkill(id, skill)]!),
      mastery: keyed(speciesIds, () => 0), perks: [], upgrades: { pulse: 0, scatter: 0 },
    })),
    route: 0, journal: 0, travelIndex: 0, salvage: 0, grip: 0,
  }
}

export function award(state: Progression, id: HunterId, skill: Skill, amount: number, levelXP = amount): Progression {
  const hunter = state.hunters[id]
  const xp = Math.min(levels[99]!, hunter.xp + levelXP)
  const gain = Math.round(amount * (0.8 + affinity(id, skill) / 200))
  const value = Math.min(skillRanks[100]!, hunter.skillXP[skill] + gain)
  if (xp === hunter.xp && value === hunter.skillXP[skill]) return state
  const updated = { ...hunter, xp, skillXP: { ...hunter.skillXP, [skill]: value } }
  return { ...state, hunters: { ...state.hunters, [id]: updated } }
}

export function milestones(state: Progression, events: readonly Milestone[]) {
  for (const event of events) {
    const maximum = event.type === 'route' ? 3 : event.type === 'regionalRoute' ? 2 : 5
    if (!isHunterId(event.hunter) || !Number.isInteger(event.index) || event.index < 0 || event.index >= maximum) continue
    const bit = 1 << event.index
    const visited = state[event.type] ?? 0
    if (visited & bit) continue
    const driving = event.type !== 'journal'
    state = award({ ...state, [event.type]: visited | bit }, event.hunter, driving ? 'drive' : 'investigate', driving ? 28 : 16)
  }
  return state
}

const huntUses: readonly HuntUse[] = ['pulse', 'scatter', 'melee', 'stamina', 'occult']

export function awardHunt(state: Progression, species: SpeciesId, activity: HuntActivity | undefined, generated: boolean) {
  if (!activity || !isHunterId(activity.lead)) return state
  for (const id of hunterIds) {
    const uses = activity.uses[id]
    const active = id === activity.lead
    if (!active && !huntUses.some(skill => Number.isInteger(uses?.[skill]) && (uses?.[skill] ?? 0) > 0)) continue
    state = award(state, id, 'hunt', active ? 42 : 31, active ? 140 : 105)
    for (const skill of huntUses) {
      const count = uses?.[skill]
      if (count && Number.isInteger(count) && count > 0) {
        const amount = Math.min(count, 6) * 6
        state = award(state, id, skill, amount, amount)
      }
    }
    const hunter = state.hunters[id]
    state = { ...state, hunters: { ...state.hunters, [id]: {
      ...hunter, mastery: { ...hunter.mastery, [species]: Math.min(100, hunter.mastery[species] + (active ? 10 : 7)) },
    } } }
  }
  return { ...state, salvage: Math.min(99, state.salvage + (generated ? 2 : 1)) }
}

export function combatBenefits(state: Progression, id: HunterId, species: SpeciesId) {
  const hunter = state.hunters[id]
  const mastery = 1 + hunter.mastery[species] * 0.0035
  return {
    pulse: mastery * (1 + hunter.upgrades.pulse * 0.1),
    scatter: mastery * (1 + hunter.upgrades.scatter * 0.1),
    melee: mastery * (1 + Math.max(0, skillOf(hunter, 'melee') - initialSkill(id, 'melee')) * 0.002),
    reload: hunter.perks.includes('reload') ? 0.85 : 1,
    dodgeCost: hunter.perks.includes('dodge') ? 24 : 28,
    rite: (hunter.perks.includes('rite') ? 0.88 : 1) * (hunter.mastery[species] >= 25 ? 0.95 : 1),
  }
}

export function steeringFactor(state: Progression, id: HunterId) {
  return 1 + state.grip * 0.06 + Math.max(0, skillOf(state.hunters[id], 'drive') - initialSkill(id, 'drive')) * 0.001
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const bounded = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max

function numbers<K extends string>(raw: unknown, keys: readonly K[], limit: number): raw is Record<K, number> {
  return object(raw) && Object.keys(raw).length === keys.length && keys.every(key => bounded(raw[key], limit))
}

export function validateProgression(raw: unknown): Progression | undefined {
  if (!object(raw) || !object(raw.hunters) || Object.keys(raw.hunters).length !== hunterIds.length ||
      !bounded(raw.route, 7) || !bounded(raw.journal, 31) || !bounded(raw.travelIndex, 100_000) || !bounded(raw.salvage, 99) || !bounded(raw.grip, 2)) return
  for (const id of hunterIds) {
    const hunter = raw.hunters[id]
    if (!object(hunter) || !bounded(hunter.xp, levels[99]!) ||
        !numbers(hunter.skillXP, skillIds, skillRanks[100]!) || !numbers(hunter.mastery, speciesIds, 100) ||
        !numbers(hunter.upgrades, ['pulse', 'scatter'] as const, 2) ||
        !Array.isArray(hunter.perks) || hunter.perks.length > perkIds.length ||
        !hunter.perks.every(perk => perkIds.includes(perk)) || new Set(hunter.perks).size !== hunter.perks.length) return
    const entry = hunter as unknown as HunterProgress
    if (perkPoints(entry) < 0 || entry.perks.some(perk => levelOf(entry) < perks[perk].level ||
          skillOf(entry, perks[perk].skill) < perks[perk].rank)) return
  }
  return { hunters: raw.hunters as Progression['hunters'], route: raw.route, journal: raw.journal, travelIndex: raw.travelIndex, salvage: raw.salvage, grip: raw.grip }
}
