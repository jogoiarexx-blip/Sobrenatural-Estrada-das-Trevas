import { expect, test } from '@playwright/test'

const sampleMs = Number(process.env.CP00_SAMPLE_MS ?? 8000)
const warmupMs = Number(process.env.CP00_WARMUP_MS ?? 2000)

test('relatório da rota técnica com seed fixa, perfil baixo e viewport 720p', async ({ page, browser }) => {
  test.setTimeout(warmupMs + sampleMs + 30_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  await expect(page.locator('#metrics')).toHaveText(/[1-9]\d* draw calls/)
  await page.bringToFront()
  const stats = await page.evaluate(async ({ sampleMs, warmupMs }) => {
    const canvas = document.querySelector('canvas')!
    const metrics = document.querySelector<HTMLElement>('#metrics')!
    const gl = canvas.getContext('webgl2')!
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    const intervals: number[] = []
    let draws = 0
    let triangles = 0
    let sectors = 0

    // Aquecimento estacionário para começar cada amostra na mesma posição.
    await new Promise(resolve => setTimeout(resolve, warmupMs))
    document.querySelector<HTMLButtonElement>('#pause')!.click()
    await new Promise<void>(resolve => {
      requestAnimationFrame(start => {
        let last = start
        function sample(now: number) {
          intervals.push(now - last)
          last = now
          draws = Math.max(draws, Number(metrics.dataset.calls))
          triangles = Math.max(triangles, Number(metrics.dataset.triangles))
          sectors = Math.max(sectors, Number(metrics.dataset.sectors))
          if (now - start >= sampleMs) resolve()
          else requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
    })
    intervals.sort((a, b) => a - b)
    const percentile = (fraction: number) => intervals[Math.ceil(intervals.length * fraction) - 1]!
    const round = (value: number) => Number(value.toFixed(2))
    const slowest = intervals.slice(-Math.ceil(intervals.length * 0.01))
    const heap = performance as Performance & { memory?: { usedJSHeapSize: number } }
    return {
      gpu,
      buffer: [canvas.width, canvas.height],
      frames: intervals.length,
      fpsMedian: round(1000 / percentile(0.5)),
      frameP95Ms: round(percentile(0.95)),
      frameP99Ms: round(percentile(0.99)),
      fpsOnePercentLow: round(1000 / (slowest.reduce((sum, value) => sum + value, 0) / slowest.length)),
      sampledMaxDrawCalls: draws,
      sampledMaxTriangles: triangles,
      sampledMaxSectors: sectors,
      heapUsedBytes: heap.memory?.usedJSHeapSize ?? null,
    }
  }, { sampleMs, warmupMs })
  expect(stats.frames).toBeGreaterThan(0)
  expect(stats.sampledMaxDrawCalls).toBeGreaterThan(0)
  console.log(JSON.stringify({ browser: browser.version(), sampleMs, warmupMs, ...stats }))
})
