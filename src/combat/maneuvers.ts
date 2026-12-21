import type { HunterId } from '../characters/exploration'
import type { Point } from '../world/training-ground'

export const dodgeTime = 0.3
export const meleeTime = 0.45
export const meleeImpact = 0.19

interface Maneuver {
  energy: number
  dodge: number
  attack: number
  lock: number
  direction: Point
}

export class Maneuvers {
  private readonly hunters = new Map<HunterId, Maneuver>()

  reset(): void { this.hunters.clear() }

  state(id: HunterId): Maneuver {
    let state = this.hunters.get(id)
    if (!state) {
      state = { energy: 100, dodge: 0, attack: 0, lock: 0, direction: { x: 0, z: 0 } }
      this.hunters.set(id, state)
    }
    return state
  }

  dodge(id: HunterId, direction: Point, cost = 28): boolean {
    const state = this.state(id)
    if (state.energy < cost || state.lock > 0 || state.attack > 0) return false
    state.energy -= cost
    state.dodge = dodgeTime
    state.lock = 0.58
    state.direction = direction
    return true
  }

  guard(id: HunterId): boolean {
    const state = this.state(id)
    if (state.energy < 20 || state.lock > 0 || state.attack > 0 || state.dodge > 0) return false
    state.energy -= 20
    state.lock = .58
    return true
  }

  melee(id: HunterId): boolean {
    const state = this.state(id)
    if (state.energy < 16 || state.attack > 0 || state.dodge > 0) return false
    state.energy -= 16
    state.attack = meleeTime
    return true
  }

  update(dt: number): void {
    for (const state of this.hunters.values()) {
      state.dodge = Math.max(0, state.dodge - dt)
      state.attack = Math.max(0, state.attack - dt)
      state.lock = Math.max(0, state.lock - dt)
      if (!state.dodge && !state.attack) state.energy = Math.min(100, state.energy + 23 * dt)
    }
  }
}
