import type { Exploration, HunterId } from '../characters/exploration'

export const recoverySeconds = 1.4
export const recoveryReach = 1.65

export class Recovery {
  private rescuer?: HunterId
  private target?: HunterId
  private progress = 0

  start(rescuer: HunterId, target: HunterId): void {
    if (this.rescuer === rescuer && this.target === target) return
    this.rescuer = rescuer
    this.target = target
    this.progress = 0
  }

  get working(): HunterId | undefined { return this.rescuer }

  cancel(): void {
    this.rescuer = undefined
    this.target = undefined
    this.progress = 0
  }

  step(exploration: Exploration, dt: number, valid: (rescuer: HunterId, target: HunterId) => boolean): HunterId | undefined {
    const { rescuer, target } = this
    if (!rescuer || !target) return
    if (exploration.states[rescuer].hp <= 0 || exploration.states[target].hp !== 0 || !valid(rescuer, target)) {
      this.cancel()
      return
    }
    this.progress += dt
    if (this.progress < recoverySeconds) return
    this.cancel()
    return exploration.revive(target) ? target : undefined
  }
}
