import type { Page } from '@playwright/test'

// Use the regular route and collisions. Sample only while standing still, before
// interacting. The gated benchmark adds five minutes to the integration test.
export async function sampleInterior(page: Page, room: string) {
  if (process.env.QA_INTERIOR_PERF !== '1') return
  await page.waitForTimeout(30_000)
  const stats = await page.evaluate(async () => {
    const node = document.querySelector<HTMLElement>('#metrics')!
    const canvas = document.querySelector('canvas')!
    const frames: number[] = []
    const start = performance.now()
    let last = start
    while (last - start < 120_000) {
      const now = await new Promise<number>(resolve => requestAnimationFrame(resolve))
      frames.push(now - last)
      last = now
    }
    frames.sort((a, b) => a - b)
    const percentile = (p: number) => frames[Math.floor(frames.length * p)]!
    const { x, z, calls, triangles } = node.dataset
    return {
      x, z, calls, triangles, w: canvas.width, h: canvas.height, frames: frames.length,
      fps: 1000 / percentile(.5), p95: percentile(.95), p99: percentile(.99),
      low: 1000 / percentile(.99), long: frames.filter(ms => ms > 100).length,
    }
  })
  console.log('SAMPLE', room, JSON.stringify(stats))
}
