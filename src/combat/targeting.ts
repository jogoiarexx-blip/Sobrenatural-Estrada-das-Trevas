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
  const parallelX = Math.abs(direction.x) < .00001
  const parallelZ = Math.abs(direction.z) < .00001
  for (const wall of walls) {
    let enter = 0
    let exit = nearest
    if (parallelX) {
      if (origin.x < wall.minX || origin.x > wall.maxX) continue
    } else {
      const a = (wall.minX - origin.x) / direction.x
      const b = (wall.maxX - origin.x) / direction.x
      enter = Math.max(0, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
      if (enter > exit) continue
    }
    if (parallelZ) {
      if (origin.z < wall.minZ || origin.z > wall.maxZ) continue
    } else {
      const a = (wall.minZ - origin.z) / direction.z
      const b = (wall.maxZ - origin.z) / direction.z
      enter = Math.max(enter, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
    }
    if (enter <= exit) nearest = enter
  }
  return nearest
}

export function targetAhead<T extends Target>(
  origin: Point, yaw: number, targets: readonly T[], walls: readonly Rectangle[], range: number, assist = 0,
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
    const radius = target.radius
    const perpendicular = Math.abs(dx * direction.z - dz * direction.x)
    if (projected < 0 || perpendicular >= radius + assist) continue
    // A assistência só corrige erros laterais. Verifique também a linha corrigida.
    let contact: number
    if (perpendicular < radius) {
      contact = Math.max(0, projected - Math.sqrt(radius ** 2 - perpendicular ** 2))
    } else {
      const length = Math.hypot(dx, dz)
      contact = projected
      if (contact >= nearest || firstBarrier(origin, { x: dx / length, z: dz / length }, walls, length) < length) continue
    }
    if (contact >= nearest) continue
    nearest = contact
    hit = target
  }
  return hit
}
