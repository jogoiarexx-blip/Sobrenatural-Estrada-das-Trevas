import type { Point } from '../world/training-ground'
import type { CarPose } from './car-footprint'

export interface Waypoint extends Point {
  name: string
  radius: number
}

export const trainingWaypoints = [
  { x: 5.2, z: -17, name: 'Desvio da barreira', radius: 3.4 },
  { x: 3.6, z: -65, name: 'Fim do percurso', radius: 4.4 },
] as const

export class TrainingRoute {
  index = 0

  constructor(private readonly waypoints: readonly Waypoint[] = trainingWaypoints) {}

  get next() {
    return this.waypoints[this.index]
  }

  update(position: Point): void {
    const point = this.next
    if (point && Math.hypot(point.x - position.x, point.z - position.z) <= point.radius) this.index += 1
  }

  guidance(pose: CarPose) {
    const point = this.next
    if (!point) return
    return guidanceTo(pose, point)
  }
}

export function guidanceTo(pose: CarPose, point: Waypoint) {
  const dx = point.x - pose.x
  const dz = point.z - pose.z
  const angle = Math.atan2(dx, -dz) + pose.yaw
  const relative = Math.atan2(Math.sin(angle), Math.cos(angle))
  return {
    name: point.name,
    distance: Math.round(Math.hypot(dx, dz)),
    relative,
    instruction: Math.abs(relative) > Math.PI * 0.75 ? 'Retorne'
      : relative > 0.3 ? 'À direita'
      : relative < -0.3 ? 'À esquerda' : 'Siga em frente',
  }
}
