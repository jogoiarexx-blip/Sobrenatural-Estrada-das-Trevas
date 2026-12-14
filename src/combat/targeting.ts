import type { Point, Rectangle } from '../world/training-ground'

export interface Target extends Point {
  radius: number
  hp: number
}

export function facing(yaw: number): Point {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) }
}

export function firstBarrier(origin: Point, direction: Point, walls: Iterable<Rectangle>, range: number): number {
  let nearest = range
  for (const wall of walls) {
    let enter = 0
    let exit = nearest
    for (const [axis, minimum, maximum] of [['x', 'minX', 'maxX'], ['z', 'minZ', 'maxZ']] as const) {
      const component = direction[axis]
      if (Math.abs(component) < 0.00001) {
        if (origin[axis] < wall[minimum] || origin[axis] > wall[maximum]) exit = -1
        continue
      }
      const near = (wall[minimum] - origin[axis]) / component
      const far = (wall[maximum] - origin[axis]) / component
      enter = Math.max(enter, Math.min(near, far))
      exit = Math.min(exit, Math.max(near, far))
    }
    if (enter <= exit) nearest = enter
  }
  return nearest
}

export function targetAhead<T extends Target>(
  origin: Point, yaw: number, targets: readonly T[], walls: Iterable<Rectangle>, range: number, assist = 0,
  visible?: (figure: T) => boolean,
): T | undefined {
  const direction = facing(yaw)
  let nearest = firstBarrier(origin, direction, walls, range)
  let hit: T | undefined
  for (const target of targets) {
    if (target.hp <= 0 || (visible && !visible(target))) continue
    const dx = target.x - origin.x
    const dz = target.z - origin.z
    const projected = dx * direction.x + dz * direction.z
    const radius = target.radius + assist
    const perpendicular = Math.abs(dx * direction.z - dz * direction.x)
    if (projected < 0 || perpendicular >= radius) continue
    const contact = Math.max(0, projected - Math.sqrt(radius ** 2 - perpendicular ** 2))
    if (contact >= nearest) continue
    nearest = contact
    hit = target
  }
  return hit
}
