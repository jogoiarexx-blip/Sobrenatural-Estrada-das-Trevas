import { seededRandom } from '../data/random'
import { bagLimit } from '../economy/market'
import type { Economy } from '../economy/market'
import { maximumMinute, startMinute } from '../world/environment/cycle'
import type { Point } from '../world/training-ground'

export const factions = {
  ordem: { name: 'Ordem dos Caçadores', rival: 'culto' },
  veu: { name: 'Sociedade do Véu', rival: 'mercadores' },
  culto: { name: 'Culto do Último Selo', rival: 'guardioes' },
  conselho: { name: 'Conselho das Bruxas', rival: 'veu' },
  clas: { name: 'Clãs de Vampiros', rival: 'ordem' },
  guardioes: { name: 'Guardiões Ancestrais', rival: 'culto' },
  mercadores: { name: 'Mercadores de Artefatos', rival: 'conselho' },
} as const
export type FactionId = keyof typeof factions
export const factionIds = Object.keys(factions) as FactionId[]
export const regions = { blackwood: 'Blackwood', silent: 'Silent Creek', raven: 'Raven Falls' } as const
export type RegionId = keyof typeof regions

export const contacts = {
  mara: {
    name: 'Mara Voss', faction: 'ordem', region: 'blackwood', point: { x: -7.5, z: -8 },
    report: 'A antiga equipe usava a Rodovia 17 para levar relatos entre as cidades. Posso colocar outra patrulha em campo.',
    task: 'Patrulha da rodovia', price: 2200, minutes: 20, good: 'ration', units: 2, tint: 0x546448,
  },
  ines: {
    name: 'Inês Vale', faction: 'veu', region: 'silent', point: { x: 12, z: -918 },
    report: 'Os moradores lembram dos casos que a equipe resolve. Quem protege uma fonte pode contar com sua ajuda de novo.',
    task: 'Buscar suprimentos', price: 3000, minutes: 26, good: 'medkit', units: 1, tint: 0x684d52,
  },
  otto: {
    name: 'Otto Serra', faction: 'guardioes', region: 'raven', point: { x: -11, z: -1391 },
    report: 'Conheço os acessos da mina. Uma equipe de reconhecimento poderia trazer peças de volta.',
    task: 'Reconhecer a mina', price: 2700, minutes: 24, good: 'tools', units: 1, tint: 0x515b68,
  },
} as const
export type ContactId = keyof typeof contacts
export const contactIds = Object.keys(contacts) as ContactId[]
type Position = 'share' | 'protect'

export interface Operation {
  id: number
  hunter: ContactId
  until: number
  chance: number
}

export interface Relations {
  factions: Partial<Record<FactionId, number>>
  regions: Partial<Record<RegionId, number>>
  trusted: Partial<Record<ContactId, Position>>
  recruits: ContactId[]
  patron?: FactionId
  active?: Operation
  last?: { id: number; hunter: ContactId; success: boolean }
  cooldown: number
}

export type NetworkAction =
  | { kind: 'trust'; contact: ContactId; stance: Position }
  | { kind: 'recruit'; contact: ContactId }
  | { kind: 'deploy'; contact: ContactId; minute: number }
  | { kind: 'collect'; id: number; minute: number }

export const emptyRelations: Relations = { factions: {}, regions: {}, trusted: {}, recruits: [], cooldown: 0 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const score = (old: number | undefined, amount: number) => clamp((old ?? 0) + amount, -100, 100)

export function nearestContact(point: Point, reach: number) {
  return contactIds.find(id => {
    const position = contacts[id].point
    return Math.abs(point.z - position.z) <= reach && Math.hypot(point.x - position.x, point.z - position.z) <= reach
  })
}

export function sponsorFor(seed: number, index: number): FactionId {
  const pick = seededRandom(seed ^ Math.imul(index, 0x5851f42d) ^ 0xa13b09ce)
  pick()
  return factionIds[Math.floor(pick() * factionIds.length)]!
}

export function contractRelations(state: Relations, complete: boolean, candidate?: FactionId): Relations {
  const { patron, ...previous } = state
  const regions = { ...state.regions, blackwood: score(state.regions.blackwood, complete ? 6 : 4) }
  if (!complete) return { ...state, regions }
  if (!patron) {
    const old = candidate && state.factions[candidate]
    return candidate && typeof old === 'number' && old < 0 ? {
      ...previous, regions, factions: { ...state.factions, [candidate]: Math.min(0, old + 4) },
    } : { ...previous, regions }
  }
  const rival = factions[patron].rival
  return { ...previous, regions, factions: {
    ...state.factions, [patron]: score(state.factions[patron], 15), [rival]: score(state.factions[rival], -9),
  } }
}

export function chanceFor(state: Relations, id: ContactId) {
  const { faction, region } = contacts[id]
  return clamp(65 + Math.floor((state.regions[region] ?? 0) / 4) + Math.floor((state.factions[faction] ?? 0) / 6), 45, 90)
}

export const canRecruit = (state: Relations, id: ContactId, solved: boolean) =>
  solved && !!state.trusted[id] && (state.factions[contacts[id].faction] ?? 0) >= 0 && !state.recruits.includes(id)

export function applyNetwork(
  state: Relations, economy: Economy, wallet: number, seed: number, solved: boolean, current: number, action: NetworkAction,
) {
  if (action.kind === 'collect') {
    const running = state.active
    if (!running || running.id !== action.id || !integer(action.minute, startMinute, maximumMinute)) return
    const minute = Math.max(current, action.minute)
    if (minute < running.until) return
    const task = contacts[running.hunter]
    const roll = seededRandom(seed ^ Math.imul(running.id, 0x9e3779b1) ^ 0xd1b54a35)
    const success = roll() < running.chance / 100
    if (success && economy.bag[task.good] + task.units > bagLimit) return
    const { active: _active, ...previous } = state
    const relations = {
      ...previous, last: { id: running.id, hunter: running.hunter, success },
      regions: { ...state.regions, [task.region]: score(state.regions[task.region], success ? 5 : -2) },
      cooldown: Math.min(maximumMinute, minute + 45),
    }
    return { relations, minute, economy: success ? {
      ...economy, bag: { ...economy.bag, [task.good]: economy.bag[task.good] + task.units },
    } : economy }
  }
  const id = action.contact
  if (!Object.hasOwn(contacts, id)) return
  const task = contacts[id]
  if (action.kind === 'trust') {
    const stance = action.stance
    if (state.trusted[id] || (stance !== 'share' && stance !== 'protect')) return
    const rival = factions[task.faction].rival
    return { economy, minute: current, relations: {
      ...state, trusted: { ...state.trusted, [id]: stance },
      factions: { ...state.factions, [task.faction]: score(state.factions[task.faction], stance === 'share' ? 10 : 3),
        [rival]: score(state.factions[rival], stance === 'share' ? -5 : 0) },
      regions: { ...state.regions, [task.region]: score(state.regions[task.region], stance === 'share' ? 4 : 9) },
    } }
  }
  if (action.kind === 'recruit') {
    if (!canRecruit(state, id, solved)) return
    return { economy, minute: current, relations: { ...state, recruits: [...state.recruits, id] } }
  }
  if (action.kind !== 'deploy' || !integer(action.minute, startMinute, maximumMinute) || state.active ||
      wallet < task.price || !state.recruits.includes(id)) return
  const minute = Math.max(current, action.minute)
  const sequence = (state.last?.id ?? 0) + 1
  if (minute < state.cooldown || minute + task.minutes > maximumMinute || sequence > 1_000_000) return
  return { minute, economy: { ...economy, spent: economy.spent + task.price }, relations: {
    ...state, active: { id: sequence, hunter: id, until: minute + task.minutes, chance: chanceFor(state, id) },
  } }
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const member = (value: unknown, registry: object): value is string => typeof value === 'string' && Object.hasOwn(registry, value)

export function validateRelations(raw: unknown): Relations | undefined {
  if (!object(raw) || !object(raw.factions) || !object(raw.regions) || !object(raw.trusted) ||
      !Array.isArray(raw.recruits) || !integer(raw.cooldown, 0, maximumMinute) ||
      !Object.entries(raw.factions).every(([key, value]) => member(key, factions) && integer(value, -100, 100)) ||
      !Object.entries(raw.regions).every(([key, value]) => member(key, regions) && integer(value, -100, 100)) ||
      !Object.entries(raw.trusted).every(([key, value]) => member(key, contacts) && (value === 'share' || value === 'protect')) ||
      !raw.recruits.every(id => member(id, contacts) && Object.hasOwn(raw.trusted as object, id)) ||
      new Set(raw.recruits).size !== raw.recruits.length) return
  if (raw.patron !== undefined && !member(raw.patron, factions)) return
  if (raw.last !== undefined && (!object(raw.last) || !integer(raw.last.id, 1, 1_000_000) ||
      !raw.recruits.includes(raw.last.hunter) || typeof raw.last.success !== 'boolean')) return
  if (raw.active !== undefined && (!object(raw.active) || !integer(raw.active.id, 1, 1_000_000) ||
      raw.active.id !== ((raw.last as Relations['last'])?.id ?? 0) + 1 ||
      !raw.recruits.includes(raw.active.hunter) || !integer(raw.active.until, startMinute, maximumMinute) ||
      !integer(raw.active.chance, 45, 90))) return
  return raw as unknown as Relations
}
