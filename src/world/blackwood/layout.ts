import type { SectorDef } from '../../data/manifests'
import { seededRandom } from '../../data/random'
import { budgets } from '../../performance/budgets'
import type { Waypoint } from '../../vehicles/training-route'
import type { GroundLayout, Point, Rectangle } from '../training-ground'

export interface Door {
  id: string
  threshold: Point
  outside: Point
  rear?: boolean
}

export interface Building {
  bounds: Rectangle
  height: number
  color: number
}

export type LandmarkId = 'motel' | 'posto' | 'cabana' | 'bar' | 'igreja' | 'fazenda' |
  'iris' | 'galeria' | 'estacao' | 'oficina-raven' | 'arquivo-mina' | 'refugio-raven' | 'bunker' | 'mercado' | 'pousada' | 'garagem' | 'radio' | 'leal' | 'vale' | 'ponte' | 'prisao'

export interface Landmark extends Building {
  id: LandmarkId
  interiorPath?: string
  name: string
  sign: string
  doors: readonly Door[]
  lot: Rectangle
}

export function rectangle(x: number, z: number, width: number, depth: number): Rectangle {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 }
}

export const landmarks: readonly Landmark[] = [
  {
    id: 'motel', name: 'Motel Alvorada', sign: 'MOTEL ALVORADA', color: 0x9d6e50, height: 4,
    bounds: rectangle(25, -132, 26, 12), lot: rectangle(25, -115, 42, 19),
    doors: [{ id: 'recepcao', threshold: { x: 19, z: -126 }, outside: { x: 19, z: -124.7 } }],
  },
  {
    id: 'posto', name: 'Posto Pinheiro', sign: 'POSTO PINHEIRO', color: 0x64918a, height: 4.5,
    bounds: rectangle(-25, -261, 21, 12), lot: rectangle(-22, -245, 37, 19),
    doors: [{ id: 'loja', threshold: { x: -23, z: -255 }, outside: { x: -23, z: -253.7 } }],
  },
  {
    id: 'cabana', name: 'Cabana da Trilha', sign: 'CABANA DA TRILHA', color: 0x805d40, height: 3.8,
    bounds: rectangle(22, -515, 14, 12), lot: rectangle(15, -501, 24, 14),
    doors: [
      { id: 'varanda', threshold: { x: 20, z: -509 }, outside: { x: 20, z: -507.7 } },
      { id: 'fundos', threshold: { x: 25, z: -521 }, outside: { x: 25, z: -522.3 }, rear: true },
    ],
  },
]

export const streets: readonly Rectangle[] = [
  rectangle(0, -279, 10, 620),
  ...[-46, 46].map(x => rectangle(x, -268, 8, 140)),
  ...[-201, -225, -289, -335].map(z => rectangle(0, z, 99, 8)),
]

export const plaza = rectangle(23, -258, 27, 40)
// Two existing facades on Rua do Centro. Their original footprints remain solid.
export const centerPlaces: readonly Landmark[] = (['radio', 'leal'] as const).map((id, side) => {
  const x = side ? 28 : -33
  const name = side ? 'Casa Leal' : 'Rádio Aurora'
  return {
    id, name, sign: name.toUpperCase(), height: 4.4 + side * .6, color: side ? 0x976d53 : 0x53767b,
    bounds: rectangle(x, -211, 12, 9), lot: rectangle(x, -202.9, 12, 7.2),
    doors: [{ id: 'entrada', threshold: { x, z: -206.5 }, outside: { x, z: -205.2 } }],
  }
})
export const buildings: readonly Building[] = [
  ...landmarks, ...centerPlaces,
  ...[-277, -306, -322].flatMap((z, i) => [-33, 28].flatMap((x, side) =>
    i === 0 && side === 0 ? [] : [{
      bounds: rectangle(x, z, 14 + i * 2, 9),
      height: 4.4 + ((i + 1) % 3) * 1.5 + side * 0.6,
      color: [0x896468, 0x626e7a, 0x79725d][i]!,
    }])),
]

export const blackwoodRoute: readonly Waypoint[] = landmarks.map(place => ({
  name: place.name, x: 1.5, z: place.doors[0]!.outside.z, radius: 8,
}))

export const blackwoodBounds: Rectangle = { minX: -61, maxX: 61, minZ: -582, maxZ: 26 }
export const doorReach = 2.25

export function nearestDoor(point: Point, places: readonly Landmark[] = landmarks) {
  let nearest: { place: Landmark; door: Door } | undefined
  let distance = doorReach
  for (const place of places) {
    for (const door of place.doors) {
      const next = Math.hypot(point.x - door.outside.x, point.z - door.outside.z)
      if (next > distance) continue
      nearest = { place, door }
      distance = next
    }
  }
  return nearest
}

export interface Tree extends Point {
  size: number
  shade: number
}

export function blackwoodTrees(definition: SectorDef): Tree[] {
  const random = seededRandom(definition.seed)
  const trees: Tree[] = []
  const center = definition.row * budgets.sectorSize
  const district = center > -380 && center < -150
  const exclusions = [...buildings.map(building => building.bounds), ...landmarks.map(place => place.lot)]
  for (const side of [-1, 1]) {
    for (let index = 0; index < 28; index += 1) {
      const x = side * (district ? 52 + random() * 10 : 30 + random() * 32)
      const z = center + (random() - 0.5) * 122
      const size = 3.3 + random() * 6.7
      const shade = 0.68 + random() * 0.38
      if (exclusions.some(box => x + 3 > box.minX && x - 3 < box.maxX && z + 3 > box.minZ && z - 3 < box.maxZ)) continue
      trees.push({ x, z, size, shade })
    }
  }
  return trees
}

export function createBlackwoodLayout(sectors: readonly SectorDef[]) {
  const treesByRow = new Map(sectors.map(sector => [sector.row, blackwoodTrees(sector)]))
  const ground: GroundLayout = {
    bounds: blackwoodBounds,
    obstacles: [
      ...buildings.map(building => building.bounds),
      ...Array.from(treesByRow.values()).flatMap(trees => trees.map(tree => rectangle(tree.x, tree.z, 0.55, 0.55))),
    ],
  }
  return { ground, treesByRow }
}
