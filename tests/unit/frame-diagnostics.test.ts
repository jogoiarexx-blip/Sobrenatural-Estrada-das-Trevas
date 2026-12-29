import { expect, it } from 'vitest'
import { frameDiagnostics } from '../../src/performance/frame-diagnostics'

it('associa o intervalo seguinte ao trabalho do quadro anterior, não à GPU', () => {
  let time = 0
  const probe = frameDiagnostics(() => time)
  probe.begin(0, true)
  time += 3; probe.mark('simulation')
  time += 5; probe.mark('presentation')
  time += 2; probe.mark('world')
  time += 4; probe.mark('streaming')
  time += 8; probe.mark('submission')
  time += 1; probe.mark('metrics')
  probe.finish()
  probe.begin(70, true)
  expect(probe.report()).toEqual({
    sampled: 1, slow: 1, maxIntervalMs: 70,
    recent: [{ intervalMs: 70, cpuMs: 23, outsideMeasuredMs: 47,
      stages: { simulation: 3, presentation: 5, world: 2, streaming: 4, submission: 8, metrics: 1 } }],
  })
})
it('não conta a pausa, perda de foco ou transição sem amostra completa', () => {
  const probe = frameDiagnostics(() => 0)
  probe.begin(0, true); probe.finish()
  probe.begin(300, false); probe.finish()
  probe.begin(10000, true); probe.finish()
  probe.discontinuity()
  probe.begin(10000, true); probe.finish()
  probe.begin(16, true); probe.finish()
  expect(probe.report()).toEqual({ sampled: 1, slow: 0, maxIntervalMs: 16, recent: [] })
})
it('mantém somente as 24 ocorrências recentes e contadores cumulativos', () => {
  const probe = frameDiagnostics(() => 0)
  for (let i = 0; i <= 40; i++) {
    probe.begin(60 + i, true); probe.finish()
  }
  const { recent, slow, sampled, maxIntervalMs } = probe.report()
  expect([slow, sampled, maxIntervalMs]).toEqual([40, 40, 100])
  expect(recent).toHaveLength(24)
  expect(recent[0]?.intervalMs).toBe(77)
  expect(recent.at(-1)?.intervalMs).toBe(100)
})
