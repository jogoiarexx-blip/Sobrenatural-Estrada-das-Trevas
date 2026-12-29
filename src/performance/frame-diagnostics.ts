// Optional local instrumentation. Timings are CPU wall-clock observations,
// never GPU execution times; the next RAF interval also includes browser waits.
const stages = ['simulation', 'presentation', 'world', 'streaming', 'submission', 'metrics'] as const
type Stage = typeof stages[number]
type StageTimes = Record<Stage, number>
const capacity = 24

export function frameDiagnostics(now = () => performance.now()) {
  let previous: StageTimes | undefined
  let current: StageTimes | undefined
  let cursor = 0
  let sampled = 0, slow = 0, maxInterval = 0
  const recent: { intervalMs: number; cpuMs: number; outsideMeasuredMs: number; stages: StageTimes }[] = []
  const round = (n: number) => Math.round(n * 100) / 100
  return {
    begin(intervalMs: number, playing: boolean) {
      if (playing && previous && Number.isFinite(intervalMs) && intervalMs > 0) {
        sampled++
        maxInterval = Math.max(maxInterval, intervalMs)
        if (intervalMs > 50) {
          slow++
          const cpu = stages.reduce((sum, stage) => sum + previous![stage], 0)
          recent.push({
            intervalMs: round(intervalMs), cpuMs: round(cpu),
            outsideMeasuredMs: round(Math.max(0, intervalMs - cpu)),
            stages: Object.fromEntries(stages.map(stage => [stage, round(previous![stage])])) as StageTimes,
          })
          if (recent.length > capacity) recent.shift()
        }
      }
      previous = undefined
      current = playing ? { simulation: 0, presentation: 0, world: 0, streaming: 0, submission: 0, metrics: 0 } : undefined
      if (current) cursor = now()
    },
    mark(stage: Stage) {
      if (!current) return
      const time = now()
      current[stage] += Math.max(0, time - cursor)
      cursor = time
    },
    finish() {
      previous = current
      current = undefined
    },
    discontinuity() {
      previous = current = undefined
    },
    report() {
      return { sampled, slow, maxIntervalMs: round(maxInterval), recent: recent.slice() }
    },
  }
}
