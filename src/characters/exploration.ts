import { moveOnGround } from '../world/training-ground'
import type { GroundLayout, Point } from '../world/training-ground'

export const hunters = {
  jim: { name: 'Jim', spawnX: 0, tall: 1, broad: 1.06 },
  sam: { name: 'Sam', spawnX: -2, tall: 1.09, broad: 0.95 },
  bob: { name: 'Bob', spawnX: 2, tall: 0.95, broad: 1.16 },
} as const

export type HunterId = keyof typeof hunters
export const hunterRadius = 0.36
export const hunterIds = Object.keys(hunters) as HunterId[]

export function isHunterId(value: string): value is HunterId {
  return Object.hasOwn(hunters, value)
}

interface HunterState {
  position: Point
  previous: Point
  facing: number
  speed: number
}

interface Movement {
  right: number
  forward: number
  turn: number
  look: number
  sprint: boolean
}

function initialState(id: HunterId): HunterState {
  const position = { x: hunters[id].spawnX, z: 8 }
  return { position, previous: { ...position }, facing: Math.PI, speed: 0 }
}

export class Exploration {
  readonly states: Record<HunterId, HunterState> = {
    jim: initialState('jim'), sam: initialState('sam'), bob: initialState('bob'),
  }

  activeId: HunterId = 'jim'
  yaw = 0

  get hunter(): HunterState {
    return this.states[this.activeId]
  }

  select(id: HunterId): void {
    this.suspend()
    this.activeId = id
    this.suspend()
  }

  suspend(): void {
    const { position, previous } = this.hunter
    previous.x = position.x
    previous.z = position.z
    this.hunter.speed = 0
  }

  place(id: HunterId, position: Point, facing: number): void {
    const state = this.states[id]
    Object.assign(state.position, position)
    Object.assign(state.previous, position)
    state.facing = facing
    state.speed = 0
  }

  step(input: Movement, elapsed: number, blocked?: (point: Point) => boolean, ground?: GroundLayout): void {
    const { position, previous } = this.hunter
    previous.x = position.x
    previous.z = position.z
    this.yaw = (this.yaw + input.turn * 1.9 * elapsed + input.look) % (Math.PI * 2)
    const scale = (input.sprint ? 6.2 : 3.65) * elapsed / Math.max(1, Math.hypot(input.right, input.forward))
    const sine = Math.sin(this.yaw)
    const cosine = Math.cos(this.yaw)
    moveOnGround(position, {
      x: (input.right * cosine - input.forward * sine) * scale,
      z: (-input.right * sine - input.forward * cosine) * scale,
    }, hunterRadius, blocked, ground)
    const dx = position.x - previous.x
    const dz = position.z - previous.z
    this.hunter.speed = Math.hypot(dx, dz) / elapsed
    if (this.hunter.speed > 0.001) this.hunter.facing = Math.atan2(dx, dz)
  }
}
