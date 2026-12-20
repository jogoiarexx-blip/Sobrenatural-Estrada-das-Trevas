import { boxes } from '../../missions/pact'
import { receivers } from '../../missions/crews'
import { distance } from '../../ai/local-navigation'
import type { CarPose } from '../../vehicles/car-footprint'
import { guidanceTo } from '../../vehicles/training-route'
import type { Waypoint } from '../../vehicles/training-route'
import type { Point } from '../training-ground'
import { roadNodes, roads } from './roads'
import type { Destination, Road, RoadNodeId } from './roads'

function project(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const fraction = Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz || 1)))
  const snapped = { x: a.x + fraction * dx, z: a.z + fraction * dz }
  return { snapped, fraction, gap: distance(point, snapped) }
}

const nodes = Object.keys(roadNodes) as RoadNodeId[]
const edgeLength = (road: Road) => distance(roadNodes[road.from], roadNodes[road.to])
const waypoint = (id: RoadNodeId): Waypoint => ({ ...roadNodes[id], radius: id === 'east' || id === 'west' ? 2.4 : id === 'watch' ? 3.6 : id === 'mara' ? 2.8 : 6 })

export function planRoute(start: Point, goal: Destination, rural = false, ridge = false): Waypoint[] {
  const mail = goal === 'mailWest' || goal === 'mailEast'
  const last = mail ? { ...boxes[goal], radius: 2.8 } : goal === 'east' || goal === 'west' ? { ...receivers[goal], radius:2.4 } : waypoint(goal)
  const remaining = distance(start, last)
  if (remaining <= last.radius) return []
  // These stops are on the shoulder. Walk the last stretch without returning to the traffic lane.
  if ((mail || goal === 'watch' || goal === 'mara' || goal === 'east' || goal === 'west') && remaining < 24) return [last]
  const cost = (edge: Road) => {
    if (ridge && edge.ridge) return edgeLength(edge) * .42
    if (rural && edge.dirt) return edgeLength(edge) * .25
    return edgeLength(edge) * (edge.dirt ? 1.4 : 1)
  }
  const nearest = roads.map(edge => ({ edge, ...project(start, roadNodes[edge.from], roadNodes[edge.to]) }))
    .reduce((best, candidate) => candidate.gap < best.gap ? candidate : best)
  const { edge, snapped, fraction, gap } = nearest
  const scores = new Map<RoadNodeId, number>([[edge.from, cost(edge) * fraction], [edge.to, cost(edge) * (1 - fraction)]])
  const previous = new Map<RoadNodeId, RoadNodeId>()
  const unvisited = new Set(nodes)
  while (unvisited.size) {
    let current: RoadNodeId | undefined
    let best = Infinity
    for (const node of unvisited) {
      const score = scores.get(node) ?? Infinity
      if (score >= best) continue
      current = node
      best = score
    }
    if (!current || current === goal) break
    unvisited.delete(current)
    for (const road of roads) {
      const next = road.from === current ? road.to : road.to === current ? road.from : undefined
      if (!next || !unvisited.has(next)) continue
      const score = best + cost(road)
      if (score >= (scores.get(next) ?? Infinity)) continue
      scores.set(next, score)
      previous.set(next, current)
    }
  }

  const result = [last]
  for (let node = previous.get(goal); node; node = previous.get(node)) result.unshift(waypoint(node))
  if (gap > 5) result.unshift({ ...snapped, name: 'Acesso à via', radius: 5 })
  if (result.length > 1 && distance(start, result[0]!) <= result[0]!.radius) result.shift()
  return result
}

export class RegionalGps {
  destination?: Destination
  rural = false
  ridge = false
  private points: Waypoint[] = []
  private cursor = 0
  private route: readonly Waypoint[] = []
  private origin: Point = roadNodes.north
  private checkIn = 0

  get next() { return this.points[this.cursor] }
  get remaining() { return this.route }

  select(destination: Destination | undefined, rural: boolean, position: Point, ridge = false): void {
    this.destination = destination
    this.rural = rural
    this.ridge = ridge
    this.points = destination ? planRoute(position, destination, rural, ridge) : []
    this.cursor = 0
    this.route = this.points
    this.origin = { x: position.x, z: position.z }
    this.checkIn = 1
  }

  update(position: Point, elapsed: number): void {
    const target = this.next
    if (!target) return
    const destination = this.points.at(-1)!
    if (destination !== target && distance(position, destination) <= destination.radius) {
      this.cursor = this.points.length
      this.route = []
      return
    }
    if (distance(position, target) <= target.radius) {
      this.cursor += 1
      this.route = this.points.slice(this.cursor)
      this.origin = target
      return
    }
    this.checkIn -= elapsed
    if (this.checkIn > 0) return
    this.checkIn = 1
    if (project(position, this.origin, target).gap > 17) this.select(this.destination, this.rural, position, this.ridge)
  }

  guidance(pose: CarPose) {
    return this.next && guidanceTo(pose, this.next)
  }
}
