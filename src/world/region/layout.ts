import { byRidge, laybys, serviceBays, valleyEdge } from './highlands'

import { forecourt, squareObstacles } from './square'
import { mast } from '../../missions/watchlight'
import { receivers } from '../../missions/crews'
import { parked } from './street-life'
import type { SectorDef } from '../../data/manifests'
import { seededRandom } from '../../data/random'
import { budgets } from '../../performance/budgets'
import { blackwoodBounds, blackwoodTrees, buildings, rectangle, streets } from '../blackwood/layout'
import type { Tree } from '../blackwood/layout'
import { relays } from '../environment/relays'
import { roadEvents } from '../environment/road-events'
import { sectorRow } from '../sector-selection'
import type { GroundLayout, Rectangle } from '../training-ground'
import { pumps, bunker, extensionBuildings, regionalTerrain, towns } from './places'
import { districtRoads, dirtRoads, regionalLots, regionalPavement, routeSigns } from './roads'

const wreck = rectangle(roadEvents.cache.position.x, roadEvents.cache.position.z, 1.9, 4.4)
const radioSites = relays.map(item => rectangle(item.x, item.z, 1.1, 1.1))
const outdoors = [...laybys,...districtRoads, ...radioSites, ...streets, regionalPavement, ...dirtRoads, ...regionalLots, ...extensionBuildings.map(place => place.bounds),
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
  // Exclude new asphalt and lots even in the legacy Blackwood tree generator.
  const reserved = [bunker.lot, ...dirtRoads,rectangle(-15,-68,16,20), ...districtRoads, ...regionalLots, ...extensionBuildings.map(item => item.bounds)]
  for (const [row, trees] of treesByRow) {
    if (row >= -4) treesByRow.set(row, trees.filter(({x,z}) => !reserved.some(box =>
      x + 2 > box.minX && x - 2 < box.maxX && z + 2 > box.minZ && z - 2 < box.maxZ)))
  }
  for (const [x, z, size] of [
    [39,-161,5], [39,-182,6], [39,-192,5], [11,-188,6],
    [38,-970,5], [38,-980,6], [39,-1002,5], [39,-1013,6], [11,-1008,5],
    [38,-1487,4], [38,-1504,5], [10,-1497,5],
  ] as const) {
    const trees = treesByRow.get(sectorRow(z))
    if (trees && !trees.some(tree => Math.hypot(tree.x - x, tree.z - z) < 3)) {
      trees.push({ x, z, size, shade: .9 + (size - 4) * .1 })
    }
  }
  // Preserve the seeded forest outside the new pedestrian area.
  const row=sectorRow(-1402)
  const trees=treesByRow.get(row)
  if (trees) treesByRow.set(row,trees.filter(t=>t.x<forecourt.minX-2 || t.x>forecourt.maxX+2 ||
    t.z<forecourt.minZ-2 || t.z>forecourt.maxZ+2))
  // Frame the south approach while preserving driveways and both shoulders.
  const grove = treesByRow.get(0)
  if (grove) {
    const random = seededRandom(76219)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 60; i++) {
        const x = side * (10 + random() * 21)
        const z = 17 - random() * 78
        if (side < 0 && z < -27) continue
        if (grove.some(t => Math.hypot(t.x-x,t.z-z)<3.2)) continue
        grove.push({ x,z,size:5+random()*9,shade:.7+random()*.55 })
      }
    }
  }
  // Use a separate seed so the original forest and encounters don't move.
  for (const [row,trees] of treesByRow) {
    const random=seededRandom(17023-row)
    for(let i=0;i<38;i++){
      const x=65+random()*86,z=row*budgets.sectorSize+(random()-.5)*122
      if(byRidge({x,z}) || outdoors.some(b=>x>b.minX-3 && x<b.maxX+3 && z>b.minZ-3 && z<b.maxZ+3)) continue
      trees.push({x,z,size:4+random()*8,shade:.64+random()*.43})
    }
  }
  const obstacles = [
    ...squareObstacles, ...pumps.map(p => rectangle(p.x,p.z,1.2,1)),
    ...serviceBays.map(bay=>bay.pump),
    rectangle(mast.x,mast.z,.62,.62),
    ...Object.values(receivers).map(phone => rectangle(phone.x,phone.z,.67,.5)),
    ...parked.map(p => rectangle(p.x, p.z, 4.2, 1.82)),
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
    bounds: { ...blackwoodBounds, maxX:valleyEdge, minZ: towns['raven-falls'].start },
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
