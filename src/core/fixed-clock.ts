export class FixedClock {
  readonly step = 1 / 30
  private elapsed = 0

  reset(): void {
    this.elapsed = 0
  }

  advance(delta: number, simulate: (step: number) => void): number {
    this.elapsed += Number.isFinite(delta) ? Math.max(0, Math.min(delta, this.step * 4)) : 0
    while (this.elapsed >= this.step) {
      simulate(this.step)
      this.elapsed -= this.step
    }
    return this.elapsed / this.step
  }
}
