import { bagLimit } from '../economy/market'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'
import { opening } from './season'

export interface Evidence extends Point {
  room: 'motel' | 'posto' | 'cabana' | 'mercado'
  y: number
  label: string
  goal: string
  note: string
}

export const bulletin: Evidence = {
  room: 'motel', x: -.94, y: 1.16, z: -2.29, label: 'Ler boletim da estrada',
  goal: 'Leia a cópia no lado esquerdo do balcão.', note: 'O último chamado partiu da trilha. Siga para a cabana.',
}
export const cases = {
  guest: {
    title: 'O hóspede sem nome', reward: 'medkit', steps: [
      { room: 'motel', x: 2.45, y: 1.16, z: -2.32, label: 'Pegar ficha do hóspede',
        goal: 'Motel Alvorada · Vá à direita do balcão da recepção.',
        note: 'A ficha está em branco. No verso, um vale do Posto Pinheiro com a hora de amanhã.' },
      { room: 'posto', x: .09, y: 1.18, z: -2.42, label: 'Conferir segunda via',
        goal: 'Posto Pinheiro · Confira o vale no balcão do fundo da loja.',
        note: 'A caixa anotou uma entrega de remédios para a cabana. O destinatário é o próprio entregador.' },
      { room: 'cabana', x: 3.45, y: .73, z: 1.65, label: 'Abrir encomenda',
        goal: 'Cabana da Trilha · Abra o pacote no móvel à direita da entrada.',
        note: 'O mensageiro deixou uma carta. “Desta vez cheguei a tempo. Deixo o kit para o próximo.”' },
    ],
  },
  parcels: {
    title: 'A rota das lanternas', reward: 'tools', steps: [
      { room: 'mercado', x: 4, y: .86, z: 3.5, label: 'Pegar lista de entregas',
        goal: 'Mercado dos Cedros · Consulte o caixa à direita da entrada.',
        note: 'Doze lanternas entregues ao Alvorada. O recibo pede para deixar a última acesa.' },
      { room: 'motel', x: 4.14, y: .89, z: 2.6, label: 'Devolver a lista',
        goal: 'Motel Alvorada · Leve a lista à mesa da direita, perto da saída.',
        note: 'Uma luz se apaga no estacionamento. O recepcionista entrega as peças que sobraram do conserto.' },
    ],
  },
} as const satisfies Record<string, { title: string; reward: 'tools' | 'medkit'; steps: readonly Evidence[] }>
export type CaseId = keyof typeof cases
export const caseIds = Object.keys(cases) as CaseId[]
export type CaseProgress = Record<CaseId, number>
export const emptyCases: CaseProgress = { guest: 0, parcels: 0 }
export type Reading = { type: 'read'; id: CaseId | 'bulletin'; stage: number; room: string; position: Point }

export function validCases(data: unknown): data is CaseProgress {
  if (!data || typeof data !== 'object' || Object.keys(data).length !== caseIds.length) return false
  return caseIds.every(id => {
    const stage = (data as CaseProgress)[id]
    return Number.isInteger(stage) && stage >= 0 && stage <= cases[id].steps.length
  })
}

export function evidenceFor(state: Campaign, id: Reading['id']): Evidence | undefined {
  if (id === 'bulletin') return (state.season ?? opening).step === 0 ? bulletin : undefined
  return cases[id].steps[(state.cases ?? emptyCases)[id]]
}

export function inReach(item: Evidence, room: string, point: Point) {
  return room === item.room && Math.hypot(item.x - point.x, item.z - point.z) <= 1.62
}

export function readEvidence(state: Campaign, action: Reading): Campaign {
  const { id, room, position, stage } = action
  const item = evidenceFor(state, id)
  if (!item || !inReach(item, room, position)) return state
  if (id === 'bulletin') return stage === 0 ? { ...state, season: { step: 1, clues: 0 } } : state
  const progress = state.cases ?? emptyCases
  if (progress[id] !== stage) return state
  let economy = state.economy
  if (stage + 1 === cases[id].steps.length) {
    const key = cases[id].reward
    const bag = economy.bag
    if (bag[key] >= bagLimit) return state
    economy = { ...economy, bag: { ...bag, [key]: bag[key] + 1 } }
  }
  return { ...state, economy, cases: { ...progress, [id]: stage + 1 } }
}
