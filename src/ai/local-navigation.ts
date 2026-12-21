import { hunterRadius } from '../characters/exploration'
import { isGroundFree, nearbyObstacles } from '../world/training-ground'
import type { GroundLayout, Point, Rectangle } from '../world/training-ground'

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

function expand(box: Rectangle, padding: number): Rectangle {
  return { minX: box.minX - padding, maxX: box.maxX + padding, minZ: box.minZ - padding, maxZ: box.maxZ + padding }
}

function intersects(start: Point, end: Point, box: Rectangle, nearestExit = false): boolean {
  let enter = 0
  let exit = 1
  for (const [axis, min, max] of [['x', 'minX', 'maxX'], ['z', 'minZ', 'maxZ']] as const) {
    const delta = end[axis] - start[axis]
    if (Math.abs(delta) < 0.00001) {
      if (start[axis] <= box[min] || start[axis] >= box[max]) return false
      continue
    }
    const first = (box[min] - start[axis]) / delta
    const last = (box[max] - start[axis]) / delta
    enter = Math.max(enter, Math.min(first, last))
    exit = Math.min(exit, Math.max(first, last))
    if (enter >= exit) return false
  }
  if (nearestExit && enter === 0 && exit < 1 &&
      start.x > box.minX && start.x < box.maxX && start.z > box.minZ && start.z < box.maxZ) {
    // A creature touching the real obstacle may be inside its padded margin.
    // Leave through the nearest face rather than counting a path through the wall as clear.
    const nearest = Math.min(start.x-box.minX,box.maxX-start.x,start.z-box.minZ,box.maxZ-start.z)
    const x = start.x+(end.x-start.x)*exit, z = start.z+(end.z-start.z)*exit
    return !((Math.abs(x-box.minX)<.0001 && start.x-box.minX<=nearest+.0001) ||
      (Math.abs(x-box.maxX)<.0001 && box.maxX-start.x<=nearest+.0001) ||
      (Math.abs(z-box.minZ)<.0001 && start.z-box.minZ<=nearest+.0001) ||
      (Math.abs(z-box.maxZ)<.0001 && box.maxZ-start.z<=nearest+.0001))
  }
  // Permite sair de uma área que acabou de ser ocupada por um obstáculo móvel.
  return enter > 0 || exit >= 1 ||
    start.x <= box.minX || start.x >= box.maxX || start.z <= box.minZ || start.z >= box.maxZ
}

export function localPath(start: Point, goal: Point, ground: GroundLayout, parkedCar?: Rectangle, radius = hunterRadius): Point[] {
  const padding = radius + 0.11
  const search = expand({
    minX: Math.min(start.x, goal.x), maxX: Math.max(start.x, goal.x),
    minZ: Math.min(start.z, goal.z), maxZ: Math.max(start.z, goal.z),
  }, 5)
  const obstacles = Array.from(nearbyObstacles(ground, search.minZ, search.maxZ)).filter(box =>
    box.minX < search.maxX && box.maxX > search.minX && box.minZ < search.maxZ && box.maxZ > search.minZ)
  if (parkedCar) obstacles.push(parkedCar)
  const padded = obstacles.map(box => expand(box, padding))
  const clear = (a: Point, b: Point) => !padded.some(box => intersects(a, b, box, radius !== hunterRadius))
  const free = (point: Point) => isGroundFree(point, padding, { bounds: ground.bounds, obstacles })
  if (!free(goal)) return []
  if (clear(start, goal)) return [goal]

  const nodes = [start, goal]
  for (const box of padded) {
    for (const x of [box.minX - 0.09, box.maxX + 0.09]) {
      for (const z of [box.minZ - 0.09, box.maxZ + 0.09]) {
        const point = { x, z }
        if (nodes.length < 66 && free(point)) nodes.push(point)
      }
    }
  }

  const scores = nodes.map((_, i) => i === 0 ? 0 : Infinity)
  const previous = nodes.map(() => -1)
  const visited = new Set<number>()
  while (visited.size < nodes.length) {
    let nearest = -1
    let score = Infinity
    for (const [index, node] of nodes.entries()) {
      const value = scores[index]! + distance(node, goal)
      if (!visited.has(index) && value < score) {
        nearest = index
        score = value
      }
    }
    if (nearest < 0) break
    if (nearest === 1) {
      const path: Point[] = []
      for (let index = 1; index > 0; index = previous[index]!) path.unshift(nodes[index]!)
      return path
    }
    visited.add(nearest)
    for (const [index, node] of nodes.entries()) {
      if (visited.has(index)) continue
      const current = nodes[nearest]!
      const cost = scores[nearest]! + distance(current, node)
      if (cost < scores[index]! && clear(current, node)) {
        scores[index] = cost
        previous[index] = nearest
      }
    }
  }
  return []
}
