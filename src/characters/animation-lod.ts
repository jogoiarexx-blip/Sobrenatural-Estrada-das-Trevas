// Only visual animation is throttled; navigation and combat retain their own tick.
export function companionAnimation() {
  let pending = 0
  let wasCombat = false
  let visible = false
  return {
    step(dt: number, distance: number, combat: boolean): number | undefined {
      if (distance >= 44) {
        pending = 0; visible = false; wasCombat = false
        return undefined
      }
      pending += dt
      const interval = distance < 12 ? 0 : distance < 28 ? 1/15 : 1/8
      if (!visible || combat || wasCombat || pending >= interval) {
        const elapsed = pending
        pending = 0; visible = true; wasCombat = combat
        return elapsed
      }
      return undefined
    },
    reset() { pending = 0; visible = false; wasCombat = false },
  }
}
