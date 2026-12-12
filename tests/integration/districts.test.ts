import { expect, it } from 'vitest'
import mercado from '../../public/assets/world/blackwood/mercado-interior.json'
import pousada from '../../public/assets/world/silent-creek/pousada-interior.json'
import garagem from '../../public/assets/world/raven-falls/garagem-interior.json'
import manifest from '../../public/assets/world/blackwood/region.json'
import { districtPlaces, allLandmarks } from '../../src/world/region/places'
import { createRegionalLayout } from '../../src/world/region/layout'
import { parseInterior } from '../../src/world/blackwood/interior-data'
import { nearestDoor } from '../../src/world/blackwood/layout'
import { isGroundFree } from '../../src/world/training-ground'
import { fitsInTrainingArea } from '../../src/vehicles/car-footprint'
import { roadNodes, districtRoads } from '../../src/world/region/roads'
import { planRoute } from '../../src/world/region/gps'

const { ground, treesByRow } = createRegionalLayout(manifest.sectors)
const fixtures = [
  ['mercado', mercado, 'cedarsSouth', 'cedarsNorth'],
  ['pousada', pousada, 'lakeSouth', 'lakeNorth'],
  ['garagem', garagem, 'railSouth', 'railNorth'],
] as const

for (const [id, plan, south, north] of fixtures) {
  it(`permite chegar ao destino ${id} pelos dois acessos, estacionar e entrar`, () => {
    const shop = districtPlaces.find(place => place.id === id)!
    const goal = roadNodes[id]
    expect(goal.name).toEqual(shop.name)
    expect(planRoute(roadNodes.north, id).map(node => node.name)).toContain(roadNodes[south].name)
    expect(planRoute(roadNodes.end, id).map(node => node.name)).toContain(roadNodes[north].name)
    for (const corner of [roadNodes[south], roadNodes[north], goal]) {
      for (let i = 0; i < 16; i++) expect(fitsInTrainingArea({ ...corner, yaw: i * Math.PI / 8 }, ground)).toBe(true)
    }
    const entry = shop.doors[0]!.outside
    expect(nearestDoor(entry, allLandmarks)?.place).toBe(shop)
    for (let z = entry.z; z <= goal.z; z += .25) expect(isGroundFree({ x: entry.x, z }, .45, ground)).toBe(true)
    const room = parseInterior(plan, shop)
    const { spawn, threshold } = room.doorways[0]!
    expect(isGroundFree(threshold, .4, room.ground)).toBe(true)
    for (const offset of [-.9, 0, .9]) expect(isGroundFree({ x: spawn.x + offset, z: spawn.z }, .36, room.ground)).toBe(true)
  })
}

it('mantém os troncos fora do asfalto e dos novos pátios', () => {
  for (const { x, z } of [...treesByRow.values()].flat()) {
    for (const box of [...districtRoads, ...districtPlaces.map(shop => shop.lot)]) {
      expect(x + .28 < box.minX || x - .28 > box.maxX || z + .28 < box.minZ || z - .28 > box.maxZ).toBe(true)
    }
  }
})
