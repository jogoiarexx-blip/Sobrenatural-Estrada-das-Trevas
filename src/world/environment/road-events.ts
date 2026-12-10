import type { Point } from '../training-ground'
import type { Period, Weather } from './cycle'

export const roadEvents = {
  cache: {
    position: { x: 10.5, z: -670 }, title: 'Veículo abandonado',
    action: 'Recolher combustível', done: 'Combustível de reserva recolhido.',
  },
  signal: {
    position: { x: 8.8, z: -1160 }, title: 'Alerta no rádio',
    action: 'Traçar desvio para Raven Falls', done: 'Desvio traçado. A Rodovia 17 continua aberta.',
  },
  beacon: {
    position: { x: 10.5, z: -1325 }, title: 'Lanterna no acostamento',
    action: 'Recolher kit médico', done: 'Kit médico guardado no estoque da equipe.',
  },
} as const
export type RoadEventId = keyof typeof roadEvents
export type RoadReward = Exclude<RoadEventId, 'signal'>

const ids = Object.keys(roadEvents) as RoadEventId[]
const bits: Record<RoadReward, number> = { cache: 1, beacon: 2 }
export const rewardBit = (id: RoadReward) => bits[id]

export function eventAvailable(id: RoadEventId, period: Period, weather: Weather, receipts: number): boolean {
  if (id === 'signal') return weather !== 'clear'
  if (receipts & rewardBit(id)) return false
  return id === 'cache' || period === 'night'
}

export function nearbyRoadEvent(position: Point, period: Period, weather: Weather, receipts: number): RoadEventId | undefined {
  return ids.find(id => {
    const target = roadEvents[id].position
    return Math.abs(position.z - target.z) <= 54 && Math.abs(position.x - target.x) <= 25 &&
      eventAvailable(id, period, weather, receipts)
  })
}
