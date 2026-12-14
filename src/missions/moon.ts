import { distance } from '../hunts/catalog'
import { emptyRelations } from '../network/relations'
import { dailyMinute, maximumMinute, startMinute } from '../world/environment/cycle'
import type { Destination } from '../world/region/roads'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'
import type { Season } from './season'

export const moonTitle = 'O nome no sino'
export const notebook = '21h10. Tranquei a corrente por fora. Ouvi meu irmão pedir socorro no celeiro. Célia jura que Davi estava com ela no Bar do Riacho. Quem foi que eu tranquei? — Adélia'
export const testimony = 'Davi estava aqui às nove e dez. Quando o sino tocou, o crachá que ele trazia no bolso começou a chamar por ele. Primeiro o som mais grave, depois o mais agudo, por último o do meio.'
export const ledger = '21h10 · Davi, mesa quatro. Deixou o café esfriar. Correu para o cemitério atrás da voz no crachá. Anotei os toques do sino no guardanapo. Grave, agudo, médio. — Célia'
export const inscription = 'O bronze guarda dois nomes. Uma voz roubou o de Davi. A outra ainda bate ponto em Raven Falls.'
export const rescue = 'Uma voz sai do bronze. “Adélia? Eu estou com frio.” Ao lado das lápides, as pegadas voltam a ser de botas.'
export const celia = { x: .96, z: -4.65 }
export const onShift = (minute: number) => dailyMinute(minute) >= 600 && dailyMinute(minute) < 1380
export const bells = ['Grave', 'Médio', 'Agudo'] as const
export type Bell = typeof bells[number]
export const inTune = (notes: readonly Bell[]) =>
  notes.length === 3 && notes[0] === 'Grave' && notes[1] === 'Agudo' && notes[2] === 'Médio'

const spots = {
  fazenda: { x: 2.36, z: 2.4 },
  bar: { x: 0, z: -3.36 },
  igreja: { x: 0, z: -5.59 },
}
export type MoonRoom = keyof typeof spots
export type MoonStage = 'book' | 'witness' | 'ledger' | 'seal' | 'seal-ledger' | 'freed'
export type MoonAction = { kind: 'moon'; step: number; room: MoonRoom; position: Point } & (
  | { take: 'book' | 'freed' }
  | { take: 'witness' | 'ledger'; minute: number }
  | { take: 'seal'; notes: readonly Bell[] }
)

export const sealed = (s: Season) => s.moon === 'seal' || s.moon === 'seal-ledger'
export const barClue = (s: Season) => s.moon === 'ledger' || s.moon === 'seal-ledger' ? ledger : testimony

export function validMoon(s: Season) {
  if (s.moon === undefined) return true
  if (s.moon === 'freed') return s.step >= 5
  return s.step >= 4 && (s.moon === 'book' || s.moon === 'witness' || s.moon === 'ledger' || sealed(s))
}

export function moonGoal(s: Season): { destination: Destination; goal: string } | undefined {
  if (s.step !== 3 && s.step !== 4) return
  if (!s.moon) return { destination: 'farm', goal: 'Na Fazenda Holloway, use E no caderno sobre a mesa à direita da entrada.' }
  if (s.moon === 'book') return { destination: 'bar', goal: 'No Bar do Riacho, use E no centro do balcão. Procure Célia ou o livro de contas.' }
  if (s.clues !== 3) return { destination: 'cemetery', goal: 'Use B nas pegadas e no crachá junto às lápides. Volte à igreja antes de iniciar a caçada.' }
  return { destination: 'church', goal: sealed(s) ? 'Volte ao altar com E e decida o destino de Davi.' : 'Entre na Igreja da Colina. Use E no carrilhão do altar e reproduza os três toques.' }
}

export function moonTarget(s: Season | undefined, room: string | undefined, point: Point): MoonRoom | undefined {
  if (!s || (s.step !== 3 && s.step !== 4)) return
  if (room !== 'fazenda' && room !== 'bar' && room !== 'igreja') return
  if (room === 'bar' && (!s.moon || point.z < -3.125)) return
  if (room === 'igreja' && (!s.moon || s.moon === 'book' || point.z < -5.275)) return
  if (distance(point, spots[room]) <= 1.95) return room
}

export function investigateMoon(state: Campaign, s: Season, action: MoonAction): Campaign {
  const { room, position, take } = action
  if (room !== moonTarget(s, room, position)) return state
  if (take === 'book' && room === 'fazenda' && !s.moon)
    return { ...state, season: { ...s, step: 4, moon: take } }
  if ((take === 'witness' || take === 'ledger') && room === 'bar' && s.moon === 'book' &&
      action.minute >= (state.world?.minute ?? startMinute) && action.minute <= maximumMinute &&
      onShift(action.minute) === (take === 'witness'))
    return { ...state, season: { ...s, moon: take } }
  if (room !== 'igreja') return state
  if (take === 'seal' && (s.moon === 'witness' || s.moon === 'ledger') && inTune(action.notes))
    return { ...state, season: { ...s, moon: s.moon === 'ledger' ? 'seal-ledger' : 'seal' } }
  if (take !== 'freed' || !sealed(s) || s.clues !== 3) return state
  const relations = state.relations ?? emptyRelations
  const regions = { ...relations.regions, silent: Math.min(100, (relations.regions.silent ?? 0) + 6) }
  return { ...state, season: { ...s, moon: take, step: 5, clues: 0 }, relations: { ...relations, regions } }
}
