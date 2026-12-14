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

export interface HunterState {
  position: Point
  previous: Point
  facing: number
  speed: number
  hp: number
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
  return { position, previous: { ...position }, facing: Math.PI, speed: 0, hp: 100 }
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

  select(id: HunterId): boolean {
    if (this.states[id].hp <= 0) return false
    this.suspend()
    this.activeId = id
    this.suspend()
    return true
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

  damage(id: HunterId, amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return
    this.states[id].hp = Math.max(0, this.states[id].hp - amount)
  }

  revive(id: HunterId): boolean {
    const state = this.states[id]
    if (state.hp !== 0) return false
    state.hp = 35
    return true
  }

  step(input: Movement, elapsed: number, blocked?: (point: Point) => boolean, ground?: GroundLayout): void {
    this.yaw = (this.yaw + input.turn * 1.9 * elapsed + input.look) % (Math.PI * 2)
    const scale = (input.sprint ? 6.2 : 3.65) * elapsed / Math.max(1, Math.hypot(input.right, input.forward))
    const sine = Math.sin(this.yaw)
    const cosine = Math.cos(this.yaw)
    this.move(this.activeId, {
      x: (input.right * cosine - input.forward * sine) * scale,
      z: (-input.right * sine - input.forward * cosine) * scale,
    }, elapsed, blocked, ground)
  }

  move(id: HunterId, delta: Point, elapsed: number, blocked?: (point: Point) => boolean, ground?: GroundLayout): void {
    const state = this.states[id]
    const { position, previous } = state
    previous.x = position.x
    previous.z = position.z
    if (state.hp > 0) moveOnGround(position, delta, hunterRadius, blocked, ground)
    const dx = position.x - previous.x
    const dz = position.z - previous.z
    state.speed = Math.hypot(dx, dz) / elapsed
    if (state.speed > 0.001) {
      const turn = Math.atan2(dx, dz) - state.facing
      state.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-18 * elapsed))
    }
  }
}
