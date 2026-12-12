import type { SectorDef } from '../../data/manifests'
import { seededRandom } from '../../data/random'
import { budgets } from '../../performance/budgets'
import { blackwoodBounds, blackwoodTrees, buildings, rectangle, streets } from '../blackwood/layout'
import type { Tree } from '../blackwood/layout'
import { relays } from '../environment/relays'
import { roadEvents } from '../environment/road-events'
import { sectorRow } from '../sector-selection'
import type { GroundLayout, Rectangle } from '../training-ground'
import { extensionBuildings, regionalTerrain, towns } from './places'
import { dirtRoads, regionalLots, regionalPavement, routeSigns } from './roads'

const wreck = rectangle(roadEvents.cache.position.x, roadEvents.cache.position.z, 1.9, 4.4)
const radioSites = relays.map(item => rectangle(item.x, item.z, 1.1, 1.1))
const outdoors = [...radioSites, ...streets, regionalPavement, ...dirtRoads, ...regionalLots, ...extensionBuildings.map(place => place.bounds),
  ...regionalTerrain.fields, regionalTerrain.cemetery, regionalTerrain.creek, wreck]
const allBuildings = [...buildings, ...extensionBuildings]

function regionalTrees(definition: SectorDef): Tree[] {
  const random = seededRandom(definition.seed)
  const trees: Tree[] = []
  const center = definition.row * budgets.sectorSize
  const count = center < -790 && center > -1040 ? 44 : 56
  for (let index = 0; index < count; index += 1) {
    const x = (random() - 0.5) * 117
    const z = center + (random() - 0.5) * 122
    const size = 3.3 + random() * 6.7
    const shade = 0.68 + random() * 0.38
    if (!outdoors.some(box => x + 3 > box.minX && x - 3 < box.maxX &&
        z + 3 > box.minZ && z - 3 < box.maxZ)) trees.push({ x, z, size, shade })
  }
  return trees
}

export function createRegionalLayout(sectors: readonly SectorDef[]) {
  const treesByRow = new Map(sectors.map(sector => [sector.row, sector.row >= -4 ? blackwoodTrees(sector) : regionalTrees(sector)]))
  const obstacles = [
    ...allBuildings.map(building => building.bounds),
    wreck, ...radioSites,
    ...regionalTerrain.rails,
    ...regionalTerrain.bank,
    ...regionalTerrain.graves.map(({ x, z }) => rectangle(x, z, 0.55, 0.23)),
    ...routeSigns.map(sign => rectangle(sign.x, sign.z, 0.24, 0.24)),
    ...Array.from(treesByRow.values()).flatMap(trees => trees.map(tree => rectangle(tree.x, tree.z, 0.55, 0.55))),
  ]
  const byRow = new Map<number, Rectangle[]>()
  for (const box of obstacles) {
    for (let row = sectorRow(box.minZ); row <= sectorRow(box.maxZ); row += 1) {
      const bucket = byRow.get(row)
      if (bucket) bucket.push(box)
      else byRow.set(row, [box])
    }
  }
  const ground: GroundLayout = {
    bounds: { ...blackwoodBounds, minZ: towns['raven-falls'].start },
    obstacles,
    query(minZ, maxZ) {
      const start = sectorRow(minZ)
      const end = sectorRow(maxZ)
      if (start === end) return byRow.get(start) ?? []
      const candidates = new Set<Rectangle>()
      for (let row = start; row <= end; row += 1) {
        for (const box of byRow.get(row) ?? []) candidates.add(box)
      }
      return candidates
    },
  }
  return { ground, treesByRow }
}
