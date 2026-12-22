import { ridgeNodes, ridgeSegments } from './highlands'
import { boxes } from '../../missions/pact'
import { mast } from '../../missions/watchlight'
import { roadEvents } from '../environment/road-events'
import { rescueStop } from '../../missions/road-rescue'
import { receivers } from '../../missions/crews'
import { rectangle } from '../blackwood/layout'
import type { Point } from '../training-ground'
import { cityNames, districtNames, districtPlaces, regionalPlaces, roadside, towns } from './places'

export interface RoadNode extends Point {
  name: string
}

export interface Road {
  readonly from: keyof typeof roadNodes
  readonly to: keyof typeof roadNodes
  readonly dirt?: boolean
  readonly ridge?: boolean
}

const lane = 1.5
const ruralLane = -38
function parking(id: keyof typeof districtNames) {
  const shop = districtPlaces.find(item => item.id === id)!
  return { x: shop.doors[0]!.outside.x, z: shop.bounds.maxZ + 6, name: shop.name }
}
const corner = (z: number, name: string) => ({ x: 46, z, name })
const access = (z: number, name: string) => ({ x: lane, z, name })
export const roadNodes = {
  // Vehicles stop on the shoulder. The last few metres to the pole are on foot.
  east: { ...receivers.east, x:5.25 },
  west: { ...receivers.west, x:-5.25 },
  mailIn: access(boxes.mailWest.z, 'Correio da Rodovia 17'),
  mailWest: { ...boxes.mailWest, x: -5.25 },
  mailEast: { ...boxes.mailEast, x: 5.25 },
  maraIn: access(-8, 'Acostamento oeste'),
  mara: { x: -7.5, z: -8, name: 'Mara Voss' },
  radio: { x: -33, z: -201, name: 'Rádio Aurora' },
  leal: { x: 28, z: -201, name: 'Casa Leal' },
  cedarsIn: access(-152, 'Entrada da Vila dos Cedros'),
  cedarsOut: access(-201, 'Rua do Centro'),
  cedarsSouth: corner(-152, districtNames.mercado),
  cedarsPark: corner(parking('mercado').z, 'Pátio do mercado'),
  cedarsNorth: corner(-201, 'Rua do Centro'),
  mercado: parking('mercado'),
  lakeOut: access(-1024, 'Saída da Alameda'),
  lakeSouth: corner(-959, districtNames.pousada),
  lakePark: corner(parking('pousada').z, 'Pátio da pousada'),
  lakeNorth: corner(-1024, 'Rua do Bosque'),
  pousada: parking('pousada'),
  railIn: access(-1462, 'Entrada do Pátio Ferroviário'),
  railOut: access(-1516, 'Rua dos Galpões'),
  railSouth: corner(-1462, districtNames.garagem),
  railPark: corner(parking('garagem').z, 'Pátio da garagem'),
  railNorth: corner(-1516, 'Rua dos Galpões'),
  garagem: parking('garagem'),
  north: { x: lane, z: 23, name: 'Rodovia 17' },
  ...ridgeNodes,
  bunkerIn: access(-426,'Ramal da Vigília'),
  bunker: { x: -45, z: -426, name: 'Bunker dos Caçadores' },
  watchIn: access(mast.z, 'Acostamento da Vigília'),
  watch: { x:-5.75, z:mast.z, name:'Poste da Vigília' },
  overlook: access(roadEvents.cache.position.z, 'Mirante do Vale'),
  ascent: access(roadEvents.beacon.position.z, 'Subida da Serra'),
  curve: access(rescueStop, 'Curva dos Pinheiros'),
  motelIn: access(-120, 'Entrada do motel'),
  posto: { x: -10, z: -245, name: 'Posto Pinheiro' },
  motel: { x: 19, z: -120, name: 'Motel Alvorada' },
  blackwood: { x: lane, z: towns.blackwood.z, name: cityNames.blackwood },
  cabana: { x: lane, z: -507.7, name: 'Cabana da Trilha' },
  junction: { x: lane, z: -550, name: 'Entroncamento de Blackwood' },
  irisIn: access(-885.5, 'Travessa do Estúdio'),
  iris: { x: -19, z: -885.5, name: 'Foto Íris' },
  farmIn: access(-852, 'Entrada da fazenda'),
  farm: { x: 21, z: -852, name: 'Fazenda Holloway' },
  'silent-creek': { x: lane, z: towns['silent-creek'].z, name: cityNames['silent-creek'] },
  bar: { x: 17, z: -922, name: 'Bar do Riacho' },
  valeIn: access(-749, 'Entrada do Vale'),
  vale: {x:20,z:-749,name:'Posto do Vale · Conveniência'},
  prisonIn: access(-1069, 'Acesso à prisão'),
  prisao: {x:30,z:-1069,name:'Prisão do Desfiladeiro'},
  ponteIn: access(-1199, 'Entrada do posto da Ponte'),
  ponte: {x:20,z:-1199,name:'Posto da Ponte · Conveniência'},
  cemeteryIn: access(-1000, 'Entrada do cemitério'),
  cemetery: { x: -7.5, z: -1000, name: 'Cemitério da Colina' },
  churchIn: access(-959, 'Entrada da igreja'),
  church: { x: -17, z: -958, name: 'Igreja da Colina' },
  bridge: { x: lane, z: -1278, name: 'Ponte da Cascata' },
  squareIn: access(-1401.7,'Entrada da praça'),
  square: { x:-10, z:-1401.7, name:'Praça do Turno' },
  refuge: { x: lane, z: -1377, name: 'Refúgio dos Mineiros' },
  'raven-falls': { x: lane, z: towns['raven-falls'].z, name: cityNames['raven-falls'] },
  stationIn: { x: -22, z: -1428, name: 'Acesso à estação' },
  station: { x: -22, z: -1438, name: 'Estação da Serra' },
  mineIn: access(-1478, 'Entrada da mina'),
  mine: { x: -17, z: -1476, name: 'Arquivo da Mina' },
  galleryIn: access(-1510, 'Ramal da galeria'),
  gallery: { x: -20, z: -1510, name: 'Galeria do Eco' },
  end: { x: lane, z: -1524, name: 'Fim da estrada da mina' },
  westNorth: { x: ruralLane, z: -550, name: 'Desvio da Floresta' },
  westCreek: { x: ruralLane, z: towns['silent-creek'].z, name: 'Estrada das Fazendas' },
  westMine: { x: ruralLane, z: towns['raven-falls'].z, name: 'Estrada dos Mineiros' },
} as const satisfies Record<string, RoadNode>

export type RoadNodeId = keyof typeof roadNodes
const highway: readonly RoadNodeId[] = [
  'north', 'maraIn', 'mailIn', 'watchIn', 'curve', 'motelIn', 'cedarsIn', 'cedarsOut', 'blackwood', 'groveIn', 'bunkerIn', 'cabana', 'junction', 'overlook', 'valeIn', 'farmIn', 'irisIn', 'silent-creek',
  'churchIn', 'cemeteryIn', 'lakeOut', 'prisonIn', 'ponteIn', 'bridge', 'ascent', 'refuge', 'squareIn', 'raven-falls', 'railIn', 'mineIn', 'galleryIn', 'railOut', 'end',
]
const dirtLinks = [
  ['junction', 'westNorth'], ['westNorth', 'westCreek'], ['westCreek', 'silent-creek'],
  ['westCreek', 'westMine'], ['westMine', 'stationIn'], ['stationIn', 'raven-falls'],
] as const

const sideLinks = [
  ['cedarsNorth','groveSouth'], ['groveIn','groveWest'], ['groveWest','groveNorth'],
  ['lakeSouth','lakeEast'], ['lakeNorth','waterNorth'],
  ['railSouth','furnaceSouth'], ['railNorth','furnaceNorth'],
  ['cedarsIn','cedarsSouth'], ['cedarsSouth','cedarsPark'], ['cedarsPark','cedarsNorth'], ['cedarsNorth','leal'], ['leal','cedarsOut'],
  ['churchIn','lakeSouth'], ['lakeSouth','lakePark'], ['lakePark','lakeNorth'], ['lakeNorth','lakeOut'],
  ['railIn','railSouth'], ['railSouth','railPark'], ['railPark','railNorth'], ['railNorth','railOut'],
] as const
const parkingLinks = [
  ['valeIn','vale'], ['ponteIn','ponte'], ['prisonIn','prisao'],
  ['groveTurn','pineVillage'], ['waterTurn','waterVillage'], ['furnaceTurn','foundry'],
  ['squareIn','square'], ['stationIn','station'], ['mineIn','mine'], ['galleryIn','gallery'],
  ['irisIn','iris'], ['farmIn','farm'], ['silent-creek','bar'], ['churchIn','church'], ['cemeteryIn','cemetery'],
  ['mailIn','mailWest'], ['mailIn','mailEast'], ['watchIn','watch'], ['maraIn','east'], ['mara','west'], ['maraIn','mara'], ['cedarsOut','radio'], ['blackwood','posto'], ['motelIn','motel'],
  ['cedarsPark','mercado'], ['lakePark','pousada'], ['railPark','garagem'],
] as const
export const districtRoads = sideLinks.map(([from, to]) => {
  const a = roadNodes[from], b = roadNodes[to]
  return rectangle((a.x + b.x) / 2, (a.z + b.z) / 2, Math.abs(a.x - b.x) + 8, Math.abs(a.z - b.z) + 8)
})

export const roads: readonly Road[] = [
  ...ridgeSegments,
  { from:'bunkerIn', to:'bunker', dirt:true },
  ...[...sideLinks, ...parkingLinks].map(([from, to]) => ({ from, to })),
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
  'blackwood', 'mara', 'bunker', 'motel', 'posto', 'mercado', 'radio', 'leal', 'cabana', 'silent-creek', 'farm', 'iris', 'bar', 'church', 'cemetery', 'pousada',
  'pineVillage', 'waterVillage', 'foundry', 'vale', 'ponte', 'prisao',
  'raven-falls', 'refuge', 'square', 'station', 'mine', 'gallery', 'garagem', 'east', 'west', 'motelIn', 'curve', 'watch', 'overlook', 'ascent', 'mailWest', 'mailEast',
] as const satisfies readonly RoadNodeId[]
export type Destination = (typeof destinations)[number]
export const isDestination = (id: string): id is Destination => destinations.some(item => item === id)

export const routeSigns = [
  { x: -12, z: -411, name: 'Bunker · Oeste' },
  { x: 7.5, z: -323, name: 'Serra · Leste' },
  { x: 7.5, z: -945, name: 'Serra · Leste' },
  { x: 7.5, z: -1450, name: 'Serra · Leste' },
  { x: 7.5, z: -550, name: 'Silent Creek / Raven Falls' },
  { x: 7.5, z: -821, name: 'Silent Creek' },
  { x: 7.5, z: -1182, name: 'Ponte / Raven Falls' },
  { x: 7.5, z: -1345, name: 'Raven Falls' },
] as const

// The alternate entrances award the same one-time milestone as Route 17.
export const visitWaypoints = [
  { index:0, point:roadNodes['silent-creek'] }, { index:0, point:roadNodes.lakeEast },
  { index:1, point:roadNodes['raven-falls'] }, { index:1, point:roadNodes.furnaceSouth },
] as const
export const regionalLots = [...regionalPlaces, ...districtPlaces, ...roadside].map(place => place.lot)
