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
  return point.x - radius >= ground.bounds.minX && point.x + radius <= ground.bounds.maxX &&
    point.z - radius >= ground.bounds.minZ && point.z + radius <= ground.bounds.maxZ &&
    !ground.obstacles.some(box =>
      point.x + radius > box.minX && point.x - radius < box.maxX &&
      point.z + radius > box.minZ && point.z - radius < box.maxZ)
}

function sweep(axis: keyof Point, across: number, start: number, delta: number, radius: number, ground: GroundLayout): number {
  const xAxis = axis === 'x'
  const lower = xAxis ? 'minX' : 'minZ'
  const upper = xAxis ? 'maxX' : 'maxZ'
  const minAcross = xAxis ? 'minZ' : 'minX'
  const maxAcross = xAxis ? 'maxZ' : 'maxX'

  let end = Math.min(ground.bounds[upper] - radius, Math.max(ground.bounds[lower] + radius, start + delta))
  for (const box of ground.obstacles) {
    if (across <= box[minAcross] - radius || across >= box[maxAcross] + radius) continue
    const near = box[lower] - radius
    const far = box[upper] + radius
    if (delta > 0 && start <= near) end = Math.min(end, near)
    if (delta < 0 && start >= far) end = Math.max(end, far)
  }
  return end
}
