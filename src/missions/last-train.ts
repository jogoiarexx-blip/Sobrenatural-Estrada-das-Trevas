import { emptyRelations } from '../network/relations'
import type { Destination } from '../world/region/roads'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const trainTitle = 'O trem das 2h17'
export const trainSteps = {
  offered: { destination: 'station', goal: 'Entre na Estação da Serra com G. Use E no guichê do fundo para consultar o bilhete.' },
  ticket: { destination: 'mine', goal: 'Entre no Arquivo da Mina. Use E no fichário da esquerda e compare o carro e o horário.' },
  card: { destination: 'mine', goal: 'Use E na mesa do fundo do arquivo. Compare a ficha com a voz no gravador.' },
  closed: { destination: undefined, goal: 'A lista dos desaparecidos chegou às famílias. O trem voltou a parar na estação.' },
} as const satisfies Record<string, { destination?: Destination; goal: string }>
export const trainNotes = {
  ticket: 'Bilhete de ida • Carro 03 • 02h17. No verso há dois números de matrícula e a mesma impressão digital.',
  card: 'Ficha 31 • Os dois homens bateram ponto na madrugada de ontem. As certidões de óbito estão presas à mesma folha.',
  closed: 'Gravação • “O último vagão voltou vazio. O homem que pediu para fechar a galeria ainda estava lá embaixo.”',
}
export const records = [
  { id: '14', coach: '03', time: '02h07', line: 'Entrega de ferramentas' },
  { id: '31', coach: '03', time: '02h17', line: 'Acesso à galeria' },
  { id: '17', coach: '08', time: '02h17', line: 'Equipe de manutenção' },
] as const
export type TrainStage = keyof typeof trainNotes
export function validTrain(value: unknown): value is TrainStage {
  return typeof value === 'string' && Object.hasOwn(trainNotes, value)
}
export type TrainAction = { type: 'train'; room: string; position: Point } & (
  | { stage: 'ticket' | 'closed' }
  | { stage: 'card'; file: string }
)

export function trainTarget(room: string | undefined, p: Point) {
  if (room === 'estacao' && p.z > -3.03 && Math.hypot(p.x, p.z + 3.26) < 2.1) return 'ticket'
  if (room !== 'arquivo-mina') return
  if (p.x > -4.86 && Math.hypot(p.x + 4.82, p.z + .9) < 1.95) return 'card'
  if (p.z > -2.41 && Math.hypot(p.x, p.z + 2.61) < 2.1) return 'closed'
}

// Link the ledger to the original first clue even when the case preceded chapter 5.
export function checkLedger(state: Campaign): Campaign {
  const s = state.season
  if (state.train !== 'closed' || s?.step !== 5 || (s.clues & 1)) return state
  return { ...state, season: { ...s, clues: s.clues | 1 } }
}

export function applyTrain(state: Campaign, action: TrainAction): Campaign {
  if (trainTarget(action.room, action.position) !== action.stage) return state
  if (action.stage === 'ticket') return state.train ? state : { ...state, train: 'ticket' }
  if (action.stage === 'card') return state.train === 'ticket' && action.file === '31' ? { ...state, train: 'card' } : state
  if (state.train !== 'card') return state
  const relations = state.relations ?? emptyRelations
  const regions = { ...relations.regions, raven: Math.min(100, (relations.regions.raven ?? 0) + 6) }
  return checkLedger({ ...state, train: 'closed', relations: { ...relations, regions } })
}
