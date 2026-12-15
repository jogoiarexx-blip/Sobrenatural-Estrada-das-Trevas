import type { HunterId } from '../characters/exploration'
import type { GroundLayout, Point } from '../world/training-ground'
import { carHalfWidth, distanceToCar, fitsInTrainingArea, pointFromCar } from './car-footprint'
import type { CarPose } from './car-footprint'

export const seats = {
  driver: { name: 'Motorista', x: -0.44, z: -0.53 },
  front: { name: 'Dianteiro', x: 0.44, z: -0.53 },
  rearLeft: { name: 'Traseiro esquerdo', x: -0.44, z: 0.58 },
  rearRight: { name: 'Traseiro direito', x: 0.44, z: 0.58 },
} as const

export type SeatId = keyof typeof seats
export const seatOrder: readonly SeatId[] = ['driver', 'front', 'rearLeft', 'rearRight']

const reach = 1.65
export const stoppedSpeed = 0.35
const motion = { forward: 15, reverse: 4.8, accelerate: 6.2, brake: 13, coast: 5.4 } as const
const clampInput = (value: number) => Math.max(-1, Math.min(1, Number.isFinite(value) ? value : 0))

export class TrainingCar {
  readonly pose: CarPose
  readonly previous: CarPose
  private readonly occupants: Partial<Record<SeatId, HunterId>> = {}
  speed = 0

  constructor(spawn: CarPose = { x: 5.2, z: 8, yaw: 0 }, private readonly ground?: GroundLayout) {
    this.pose = { ...spawn }
    this.previous = { ...spawn }
  }

  get stopped(): boolean {
    return Math.abs(this.speed) <= stoppedSpeed
  }

  occupant(seat: SeatId): HunterId | undefined {
    return this.occupants[seat]
  }

  seatOf(id: HunterId): SeatId | undefined {
    return seatOrder.find(seat => this.occupants[seat] === id)
  }

  withinReach(point: Point): boolean {
    return distanceToCar(this.pose, point) <= reach
  }

  board(id: HunterId, point: Point, preferred?: SeatId): SeatId | undefined {
    const seat = preferred ?? seatOrder.find(candidate => !this.occupants[candidate])
    if (!seat || this.occupants[seat] || this.seatOf(id) || !this.stopped || !this.withinReach(point)) return
    this.occupants[seat] = id
    this.speed = 0
    return seat
  }

  leave(id: HunterId, clear: (point: Point) => boolean): Point | undefined {
    const seat = this.seatOf(id)
    if (!seat || !this.stopped) return
    const { x, z } = seats[seat]
    const side = Math.sign(x)
    const doorX = carHalfWidth + 0.52
    for (const candidate of [
      { x: side * doorX, z },
      { x: -side * doorX, z },
      { x: side * doorX, z: -z },
      { x: -side * doorX, z: -z },
    ]) {
      const point = pointFromCar(this.pose, candidate)
      if (!clear(point)) continue
      delete this.occupants[seat]
      this.speed = 0
      return point
    }
  }

  takeWheel(id: HunterId): boolean {
    const seat = this.seatOf(id)
    if (!seat || this.occupants.driver || !this.stopped) return false
    delete this.occupants[seat]
    this.occupants.driver = id
    this.speed = 0
    return true
  }

  sync(): void {
    Object.assign(this.previous, this.pose)
  }

  step(actor: HunterId, throttle: number, steer: number, dt: number, blocked: (pose: CarPose) => boolean, speedFactor = 1, steering = 1, traction = 1): number {
    this.sync()
    if (this.occupants.driver !== actor) {
      throttle = 0
      steer = 0
    }
    throttle = clampInput(throttle)
    steer = clampInput(steer)
    const opposing = throttle * this.speed < 0
    const target = opposing ? 0 : throttle * speedFactor * (throttle < 0 ? motion.reverse : motion.forward)
    const rate = opposing ? motion.brake * traction : throttle === 0 ? motion.coast : motion.accelerate
    const delta = target - this.speed
    this.speed += Math.sign(delta) * Math.min(Math.abs(delta), rate * dt)
    if (!this.speed) return 0

    // A 30 Hz, os dois subpassos limitam o avanço por teste de colisão a 25 cm.
    const substep = dt / 2
    const turn = steer * Math.sign(this.speed) * Math.min(Math.abs(this.speed) / 3.5, 1) * 1.55 * steering * traction * substep
    const candidate = { ...this.pose }
    for (let i = 0; i < 2; i += 1) {
      candidate.yaw = this.pose.yaw - turn
      candidate.x = this.pose.x - Math.sin(candidate.yaw) * this.speed * substep
      candidate.z = this.pose.z - Math.cos(candidate.yaw) * this.speed * substep
      const collision = !fitsInTrainingArea(candidate, this.ground)
      if (collision || blocked(candidate)) {
        const impact = collision ? Math.abs(this.speed) : 0
        this.speed = 0
        return impact > 2.5 ? impact : 0
      }
      Object.assign(this.pose, candidate)
    }
    return 0
  }
}
