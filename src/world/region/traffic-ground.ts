import { nearbyObstacles } from '../training-ground'
import type { GroundLayout, Rectangle } from '../training-ground'

export const sedanWidth = 1.94
export const sedanLength = 4.26

export function placeSedan(box: Rectangle, x: number, z: number) {
  box.minX = x - sedanWidth / 2
  box.maxX = x + sedanWidth / 2
  box.minZ = z - sedanLength / 2
  box.maxZ = z + sedanLength / 2
  return box
}

// Keep transient cars out of the permanent sector index and save data.
export function trafficGround(base: GroundLayout, cars: readonly { bounds: Rectangle }[]): GroundLayout {
  return {
    ...base,
    query(minZ, maxZ) {
      const fixed = nearbyObstacles(base, minZ, maxZ)
      let combined: Rectangle[] | undefined
      for (const car of cars) {
        if (car.bounds.maxZ < minZ || car.bounds.minZ > maxZ) continue
        combined ??= Array.from(fixed)
        combined.push(car.bounds)
      }
      return combined ?? fixed
    },
  }
}
