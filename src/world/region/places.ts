import { highlandBuildings, spanX, valleyEdge } from './highlands'
import { arcade } from './square'
import { centerPlaces, landmarks, rectangle } from '../blackwood/layout'
import type { Landmark, LandmarkId } from '../blackwood/layout'

export const cityNames = { blackwood: 'Blackwood', 'silent-creek': 'Silent Creek', 'raven-falls': 'Raven Falls' } as const
export type CityId = keyof typeof cityNames

function place(id: LandmarkId, name: string, city: CityId, x: number, z: number,
  width: number, depth: number, height: number, color: number): Landmark {
  const entrance = z + depth / 2
  return {
    id, name, sign: name.toUpperCase(), color, height,
    bounds: rectangle(x, z, width, depth),
    lot: rectangle(x / 2, entrance + 6, Math.abs(x) + 12, 12),
    doors: [{ id: 'entrada', threshold: { x, z: entrance }, outside: { x, z: entrance + 1.3 } }],
    interiorPath: `assets/world/${city}/${id}-interior.json`,
  }
}

export const silentCreekPlaces = [
  place('iris', 'Foto Íris', 'silent-creek', -19, -897, 12, 11, 3.8, 0x9a6151),
  place('bar', 'Bar do Riacho', 'silent-creek', 17, -933, 15, 10, 3.9, 0x9c7253),
  place('igreja', 'Igreja da Colina', 'silent-creek', -17, -976, 13, 17, 6.2, 0xa39b80),
  place('fazenda', 'Fazenda Holloway', 'silent-creek', 21, -864, 18, 13, 4.6, 0x885349),
]
export const ravenFallsPlaces = [
  place('oficina-raven', 'Oficina da Cascata', 'raven-falls', 17, -1443, 19, 12, 4.9, 0x67858a),
  place('arquivo-mina', 'Arquivo da Mina', 'raven-falls', -17, -1492, 18, 12, 5.5, 0x7e6e5f),
  place('refugio-raven', 'Refúgio dos Mineiros', 'raven-falls', 20, -1390, 16, 12, 4.1, 0x847969),
  place('estacao', 'Estação da Serra', 'raven-falls', -22, -1450, 19, 12, 5.35, 0x935d48),
  place('galeria', 'Galeria do Eco', 'raven-falls', -20, -1524, 20, 16, 5.9, 0x504843),
]
export const stations = [
  place('vale', 'Posto do Vale', 'silent-creek', 20, -760, 16, 10, 3.8, 0x487874),
  place('ponte', 'Posto da Ponte', 'raven-falls', 20, -1210, 16, 10, 3.8, 0x965139),
]
for (const shop of stations) shop.interiorPath = 'assets/world/blackwood/posto-interior.json'
export const pumps = stations.flatMap(shop => [14, 26].map(x => ({x, z: shop.bounds.maxZ + 9})))
export const prison = place('prisao', 'Prisão do Desfiladeiro', 'silent-creek', 30, -1100, 36, 50, 7, 0x636961)
export const roadside = [...stations, prison]
export const regionalPlaces = [...silentCreekPlaces, ...ravenFallsPlaces]
export const bunker = place('bunker', 'Bunker dos Caçadores', 'blackwood', -45, -438, 17, 12, 2.8, 0x62625c)
bunker.lot = rectangle(-44,-426,26,12)
// Each parking lot opens onto a side street instead of spanning the highway.
function storefront(id: LandmarkId, name: string, city: CityId, x: number, z: number,
  width: number, depth: number, height: number, color: number) {
  const shop = place(id, name, city, x, z, width, depth, height, color)
  const front = shop.bounds.maxZ
  const left = shop.bounds.minX - 1
  shop.lot = rectangle((left + 46) / 2, front + 6, 46 - left, 12)
  return shop
}

export const districtPlaces = [
  storefront('mercado', 'Mercado dos Cedros', 'blackwood', 26, -182, 16, 12, 4.2, 0x984c38),
  storefront('pousada', 'Pousada do Lago', 'silent-creek', 26, -1003, 18, 12, 6.1, 0x587777),
  storefront('garagem', 'Garagem do Trilho', 'raven-falls', 23, -1486, 17, 14, 7.6, 0x645958),
]
export const districtNames = { mercado: 'Vila dos Cedros', pousada: 'Alameda do Lago', garagem: 'Pátio Ferroviário' }
export const allLandmarks = [...landmarks, bunker, ...roadside, ...regionalPlaces, ...districtPlaces, ...centerPlaces]

export const towns = {
  blackwood: { z: -245, start: -590 },
  'silent-creek': { z: -916, start: -1040 },
  'raven-falls': { z: -1428, start: -1534 },
} as const

export function cityAt(z: number): CityId | undefined {
  if (z >= towns.blackwood.start) return 'blackwood'
  if (z >= towns['silent-creek'].start && z <= -830) return 'silent-creek'
  if (z >= towns['raven-falls'].start && z <= -1350) return 'raven-falls'
}

export const extensionBuildings = [
  bunker, ...roadside,
  ...regionalPlaces,
  ...highlandBuildings,
  { bounds: rectangle(20, -975, 13, 9), height: 3.8, color: 0x746d59 },
  { bounds: rectangle(41, -941, 13, 10), height: 4, color: 0x6d7980 },
  arcade,
  ...districtPlaces,
  // Short blocks with setbacks along the eastern streets.
  ...[-165, -185, -972, -996, -1013, -1477, -1502].map((z, i) => ({
    bounds: rectangle(55.5, z, 8, i === 6 ? 15 : 11),
    height: [4.3, 5.9, 3.6, 4.1, 3.4, 6.4, 5.5][i]!,
    color: [0x937261, 0x657780, 0x8c805d, 0x788566, 0x987266, 0x636b77, 0x8a6550][i]!,
  })),
  { bounds: rectangle(14, -161, 10, 7), height: 3.7, color: 0x907d66 },
  { bounds: rectangle(25, -1506, 21, 9), height: 5.2, color: 0x795649 },
  { bounds: rectangle(42, -1451, 15, 10), height: 5.2, color: 0x79615c },
]

export const regionalTerrain = {
  creek: rectangle(41, -1278, 210, 11),
  bridge: rectangle(0, -1278, 15.2, 15),
  highBridge: rectangle(spanX,-1278,14,22),
  rails: [-7.25, 7.25, spanX-6.7, spanX+6.7].map(x => rectangle(x, -1278, 0.22, 15)),
  bank: [rectangle(-53, -1278, 22, 10), rectangle(-21, -1278, 26, 10), rectangle(57, -1278, 98, 10),
    rectangle((spanX+7+valleyEdge)/2,-1278,valleyEdge-spanX-7,10)],
  graves: [-24, -20, -16, -12].flatMap(x => [-998, -1003, -1008].map(z => ({ x, z }))),
  fields: [rectangle(40, -859, 25, 31), rectangle(42, -903, 24, 24)],
  cemetery: rectangle(-18, -1004, 17, 19),
}
