import { emptyRelations } from '../network/relations'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const negativeTitle = 'O negativo da colina'
export const tripod = { x: 0, z: 1.8, lensZ: 1.5, height: 1.56 }
export const plates = [
  { id: 'window', bit: 1, label: 'Janela', x: -3.55, z: -2.1,
    note: 'No vidro aparece o círculo partido. Dentro dele, uma assinatura escrita de trás para a frente. Elias, o sacristão.' },
  { id: 'bust', bit: 2, label: 'Retrato', x: 0, z: -5.5,
    note: 'Pista falsa. A costura no pescoço e o número de série pertencem ao manequim de prova do estúdio.' },
  { id: 'bell', bit: 4, label: 'Campanário', x: 3.3, z: -.9,
    note: 'O sino da igreja não tem badalo. No reflexo do bronze, a boca de Elias está aberta.' },
] as const
export type Plate = typeof plates[number]
export type Custody = 'parish' | 'veil'
export interface Negatives { mask: number; custody?: Custody }
export type NegativeAction = { type: 'negatives'; room: string; position: Point } & (
  | { kind: 'expose'; subject: Plate['id']; focus: number }
  | { kind: 'deliver'; recipient: Custody }
)

export const exposureDistance = (p: Plate) => Math.round(Math.hypot(p.x, p.z - tripod.lensZ) * 2) / 2
export const hasPair = (n?: Negatives) => !!n && (n.mask & 5) === 5
export const found = (n?: Negatives) => Number(!!((n?.mask ?? 0) & 1)) + Number(!!((n?.mask ?? 0) & 4))
export const outcome = {
  parish: 'Elias tranca as chapas no arquivo da paróquia. No domingo, os moradores ouvem a voz dele no coro pela primeira vez em onze anos.',
  veil: 'Inês sobrepõe os negativos ao mapa do Véu. Outra torre aparece na margem da foto. No verso, alguém escreveu “Ashfield”.',
} as const

export function validNegatives(value: unknown): value is Negatives {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const n = value as Negatives
  return Number.isInteger(n.mask) && n.mask > 0 && n.mask <= 7 &&
    (n.custody === undefined || ((n.custody === 'parish' || n.custody === 'veil') && hasPair(n)))
}

export function negativeGoal(n?: Negatives) {
  if (n?.custody) return { destination: undefined, goal: outcome[n.custody] }
  if (hasPair(n)) return { destination: 'church' as const, goal: 'Entre na Igreja da Colina. Use E no livro dourado à direita do altar para decidir o destino das chapas.' }
  return { destination: 'iris' as const, goal: 'No Foto Íris, use E no tripé e ajuste o foco de cada cena. Encontre as duas imagens ligadas à igreja. ' + found(n) + '/2' }
}

export function negativeSite(room: string | undefined, p: Point, n?: Negatives) {
  if (room === 'iris' && p.z > tripod.z && Math.hypot(p.x, p.z - tripod.z) <= 2.1) return 'camera'
  if (room === 'igreja' && hasPair(n) && p.x > 2.2 && p.z > -5.9 && Math.hypot(p.x - 3.45, p.z + 5.97) < 1.85) return 'book'
}

export function applyNegatives(state: Campaign, action: NegativeAction): Campaign {
  const n = state.negatives
  if (n?.custody) return state
  const site = negativeSite(action.room, action.position, n)
  if (action.kind === 'expose') {
    const plate = plates.find(p => p.id === action.subject)
    const mask = n?.mask ?? 0
    if (site !== 'camera' || !plate || mask & plate.bit || exposureDistance(plate) !== action.focus) return state
    return { ...state, negatives: { mask: mask | plate.bit } }
  }
  const custody = action.recipient
  if (action.kind !== 'deliver' || site !== 'book' || !n || (custody !== 'parish' && custody !== 'veil')) return state
  const rep = state.relations ?? emptyRelations
  const relations = custody === 'parish'
    ? { ...rep, regions: { ...rep.regions, silent: Math.min(100, (rep.regions.silent ?? 0) + 4) } }
    : { ...rep, factions: { ...rep.factions, veu: Math.min(100, (rep.factions.veu ?? 0) + 4) } }
  return { ...state, negatives: { ...n, custody }, relations }
}
