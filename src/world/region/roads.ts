import type { Waypoint } from '../../vehicles/training-route'
import { rectangle } from '../blackwood/layout'
import type { Point } from '../training-ground'
import { cityNames, regionalPlaces, towns } from './places'

export interface RoadNode extends Point {
  name: string
}

export interface Road {
  readonly from: keyof typeof roadNodes
  readonly to: keyof typeof roadNodes
  readonly dirt?: boolean
}

const lane = 1.5
const ruralLane = -38
export const roadNodes = {
  north: { x: lane, z: 23, name: 'Rodovia 17' },
  bunker: { x: lane, z: -38, name: 'Bunker dos Caçadores' },
  motel: { x: lane, z: -124.7, name: 'Motel Alvorada' },
  blackwood: { x: lane, z: towns.blackwood.z, name: cityNames.blackwood },
  cabana: { x: lane, z: -507.7, name: 'Cabana da Trilha' },
  junction: { x: lane, z: -550, name: 'Entroncamento de Blackwood' },
  farm: { x: lane, z: -852, name: 'Fazenda Holloway' },
  'silent-creek': { x: lane, z: towns['silent-creek'].z, name: cityNames['silent-creek'] },
  church: { x: lane, z: -959, name: 'Igreja da Colina' },
  bridge: { x: lane, z: -1278, name: 'Ponte da Cascata' },
  refuge: { x: lane, z: -1377, name: 'Refúgio dos Mineiros' },
  'raven-falls': { x: lane, z: towns['raven-falls'].z, name: cityNames['raven-falls'] },
  mine: { x: lane, z: -1478, name: 'Arquivo da Mina' },
  end: { x: lane, z: -1524, name: 'Fim da estrada da mina' },
  westNorth: { x: ruralLane, z: -550, name: 'Desvio da Floresta' },
  westCreek: { x: ruralLane, z: towns['silent-creek'].z, name: 'Estrada das Fazendas' },
  westMine: { x: ruralLane, z: towns['raven-falls'].z, name: 'Estrada dos Mineiros' },
} as const satisfies Record<string, RoadNode>

export type RoadNodeId = keyof typeof roadNodes
const highway: readonly RoadNodeId[] = [
  'north', 'bunker', 'motel', 'blackwood', 'cabana', 'junction', 'farm', 'silent-creek',
  'church', 'bridge', 'refuge', 'raven-falls', 'mine', 'end',
]
const dirtLinks = [
  ['junction', 'westNorth'], ['westNorth', 'westCreek'], ['westCreek', 'silent-creek'],
  ['westCreek', 'westMine'], ['westMine', 'raven-falls'],
] as const

export const roads: readonly Road[] = [
  ...highway.slice(1).map((to, index) => ({ from: highway[index]!, to })),
  ...dirtLinks.map(([from, to]) => ({ from, to, dirt: true })),
]

export const regionalPavement = rectangle(0, (-589 - 1532) / 2, 10, 1532 - 589)
export const dirtRoads = roads.filter(edge => edge.dirt).map(({ from, to }) => {
  const a = roadNodes[from]
  const b = roadNodes[to]
  // Os acostamentos se sobrepõem nos entroncamentos e os eixos são compartilhados com o GPS.
  return rectangle((a.x + b.x) / 2, (a.z + b.z) / 2, Math.abs(a.x - b.x) + 7.4, Math.abs(a.z - b.z) + 7.4)
})

export const destinations = [
  'blackwood', 'bunker', 'motel', 'cabana', 'silent-creek', 'farm', 'church', 'raven-falls', 'refuge', 'mine',
] as const satisfies readonly RoadNodeId[]
export type Destination = (typeof destinations)[number]
export const isDestination = (id: string): id is Destination => destinations.some(item => item === id)

export const routeSigns = [
  { x: 7.5, z: -550, name: 'Silent Creek / Raven Falls' },
  { x: 7.5, z: -821, name: 'Silent Creek' },
  { x: 7.5, z: -1200, name: 'Ponte / Raven Falls' },
  { x: 7.5, z: -1345, name: 'Raven Falls' },
] as const

export const visitWaypoints: readonly Waypoint[] = (['silent-creek', 'raven-falls'] as const).map(id => ({
  ...roadNodes[id], radius: 9,
}))
export const regionalLots = regionalPlaces.map(place => place.lot)
