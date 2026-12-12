import { emptyRelations, nearestContact } from '../network/relations'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const broadcastTitle = 'A última transmissão'
export const frequency = 917 // tenths of a MHz
export const studio = { x: 0, z: -2.45 }
export const helena = { x: 1.65, z: -1.65 }
export const transcript = 'Helena, aqui é o pai. Quando a sirene tocar, tranque a porta. Se ouvir a minha voz do lado de fora, não abra. Eu ainda estou na rádio.'
export const broadcastSteps = {
  offered: { destination: 'mara', goal: 'Fale com Mara (V) no acostamento oeste, perto do início da rodovia.' },
  accepted: { destination: 'radio', goal: 'Na Rádio Aurora, use E na mesa e sintonize 91,7 FM.' },
  recorded: { destination: 'leal', goal: 'Entre na Casa Leal e fale com Helena (E).' },
  private: { destination: undefined, goal: 'A fita ficou com Helena. Blackwood ganhou confiança na equipe.' },
  archive: { destination: undefined, goal: 'Helena guardou a fita e a Ordem recebeu uma cópia para investigar a sirene.' },
} as const

export type Broadcast = Exclude<keyof typeof broadcastSteps, 'offered'>
export function validBroadcast(value: unknown): value is Broadcast {
  return typeof value === 'string' && value !== 'offered' && Object.hasOwn(broadcastSteps, value)
}

export type BroadcastAction = { type: 'broadcast'; position: Point } & (
  | { step: 'accept'; room: 'outdoor'; minute: number }
  | { step: 'record'; room: 'radio'; dial: number }
  | { step: 'private' | 'archive'; room: 'leal' }
)

export function broadcastTarget(room: string | undefined, point: Point) {
  if (room === 'radio' && point.z > studio.z && Math.hypot(point.x - studio.x, point.z - studio.z) <= 2.1) return room
  if (room === 'leal' && Math.hypot(point.x - helena.x, point.z - helena.z) <= 1.95) return room
}

export function applyBroadcast(state: Campaign, action: BroadcastAction): Campaign {
  const relations = state.relations ?? emptyRelations
  if (action.step === 'accept') {
    const away = relations.active
    if (state.broadcast || action.room !== 'outdoor' || !Number.isFinite(action.minute) ||
        (away?.hunter === 'mara' && action.minute < away.until) || nearestContact(action.position, 2.8) !== 'mara') return state
    return { ...state, broadcast: 'accepted' }
  }
  const target = broadcastTarget(action.room, action.position)
  if (action.step === 'record') {
    return state.broadcast === 'accepted' && target === 'radio' && action.dial === frequency
      ? { ...state, broadcast: 'recorded' } : state
  }
  if (state.broadcast !== 'recorded' || target !== 'leal' || !['private', 'archive'].includes(action.step)) return state
  const { regions, factions } = relations
  const reward = action.step === 'private'
    ? { regions: { ...regions, blackwood: Math.min(100, (regions.blackwood ?? 0) + 8) } }
    : { factions: { ...factions, ordem: Math.min(100, (factions.ordem ?? 0) + 8) } }
  return { ...state, broadcast: action.step, relations: { ...relations, ...reward } }
}
