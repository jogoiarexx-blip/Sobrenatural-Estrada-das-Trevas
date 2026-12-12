import { firstBarrier } from '../combat/targeting'

export function clearPath(a: Point, b: Point, ground: GroundLayout) {
  const range = Math.hypot(b.x - a.x, b.z - a.z)
  if (range < .001) return true
  const walls = nearbyObstacles(ground, Math.min(a.z, b.z), Math.max(a.z, b.z))
  return firstBarrier(a, { x: (b.x - a.x) / range, z: (b.z - a.z) / range }, walls, range) >= range
}

export interface Point {
  x: number
  z: number
}

export interface Rectangle {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface GroundLayout {
  readonly bounds: Rectangle
  readonly obstacles: readonly Rectangle[]
  query?(minZ: number, maxZ: number): Iterable<Rectangle>
}

interface Obstacle extends Rectangle {
  height: number
  color: number
}

export const trainingBounds: Rectangle = { minX: -14, maxX: 14, minZ: -84, maxZ: 17 }

export const trainingObstacles: readonly Obstacle[] = [
  { minX: -2.5, maxX: 2.5, minZ: -3.5, maxZ: -2.5, height: 0.9, color: 0xb98759 },
  { minX: -8.6, maxX: -5, minZ: -14, maxZ: -12, height: 1.2, color: 0x886849 },
  { minX: 7.5, maxX: 10.5, minZ: -10.5, maxZ: -8.5, height: 1.4, color: 0x7e674c },
]

export function nearbyObstacles(ground: GroundLayout, minZ: number, maxZ: number): Iterable<Rectangle> {
  return ground.query?.(minZ, maxZ) ?? ground.obstacles
}

export const trainingGround: GroundLayout = { bounds: trainingBounds, obstacles: trainingObstacles }

// Sweeps the footprint along each axis, allowing it to slide along a blocking face.
export function moveOnGround(position: Point, delta: Point, radius: number, blocked?: (point: Point) => boolean, ground = trainingGround): void {
  const oldX = position.x
  const oldZ = position.z
  position.x = sweep('x', position.z, position.x, delta.x, radius, ground)
  if (blocked?.(position)) position.x = oldX
  position.z = sweep('z', position.x, position.z, delta.z, radius, ground)
  if (blocked?.(position)) position.z = oldZ
}

export function isGroundFree(point: Point, radius: number, ground = trainingGround): boolean {
  if (point.x - radius < ground.bounds.minX || point.x + radius > ground.bounds.maxX ||
      point.z - radius < ground.bounds.minZ || point.z + radius > ground.bounds.maxZ) return false
  for (const box of nearbyObstacles(ground, point.z - radius, point.z + radius)) {
    if (point.x + radius > box.minX && point.x - radius < box.maxX &&
        point.z + radius > box.minZ && point.z - radius < box.maxZ) return false
  }
  return true
}

function sweep(axis: keyof Point, across: number, start: number, delta: number, radius: number, ground: GroundLayout): number {
  const xAxis = axis === 'x'
  const lower = xAxis ? 'minX' : 'minZ'
  const upper = xAxis ? 'maxX' : 'maxZ'
  const minAcross = xAxis ? 'minZ' : 'minX'
  const maxAcross = xAxis ? 'maxZ' : 'maxX'

  let end = Math.min(ground.bounds[upper] - radius, Math.max(ground.bounds[lower] + radius, start + delta))
  const minZ = xAxis ? across : Math.min(start, end)
  const maxZ = xAxis ? across : Math.max(start, end)
  for (const box of nearbyObstacles(ground, minZ - radius, maxZ + radius)) {
    if (across <= box[minAcross] - radius || across >= box[maxAcross] + radius) continue
    const near = box[lower] - radius
    const far = box[upper] + radius
    if (delta > 0 && start <= near) end = Math.min(end, near)
    if (delta < 0 && start >= far) end = Math.max(end, far)
  }
  return end
}
