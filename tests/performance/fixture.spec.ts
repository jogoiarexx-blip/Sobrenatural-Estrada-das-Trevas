import { expect, test } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { reachPlazaHunt } from '../fixtures/hunt-route'
import { walkTo } from '../fixtures/walk'

const requestedMs = process.env.CP00_SAMPLE_MS
const warmupMs = Number(process.env.CP00_WARMUP_MS ?? 2000)

for (const mode of ['CP00', 'CP01', 'CP02', 'CP03', 'CP04', 'CP05', 'CP06', 'CP07', 'CP11'] as const) {
  test(`relatório ${mode} com perfil baixo e viewport 720p`, async ({ page, browser }) => {
    const sampleMs = Number(requestedMs ?? (mode === 'CP11' ? 120_000 : mode === 'CP03' ? 38_000 : 8000))
    const warmup = mode === 'CP11' && !process.env.CP00_WARMUP_MS ? 30_000 : warmupMs
    test.setTimeout(warmup + sampleMs + (mode === 'CP07' ? 80_000 : 30_000))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const blackwood = mode !== 'CP00' && mode !== 'CP01' && mode !== 'CP02'
    await page.goto(blackwood ? './' : mode === 'CP00' ? './?modo=cp00' : './?modo=treino')
    await expect(page.getByRole('status')).toHaveText(blackwood ? 'Blackwood pronta.' : mode === 'CP00' ? 'Cena técnica CP00 pronta.' : 'Área de treino pronta.')
    await expect.poll(async () => Number(await page.locator('#metrics').getAttribute('data-calls'))).toBeGreaterThan(0)
    await page.bringToFront()
    if (mode === 'CP02' || mode === 'CP03' || mode === 'CP11') await boardHunter(page, 'jim', 'driver')
    if (mode === 'CP03' || mode === 'CP11') {
      await expect(page.locator('#vehicle-occupancy')).toContainText('Dianteiro · Sam', { timeout: 11_000 })
      await expect(page.locator('#vehicle-occupancy')).toContainText('Traseiro esquerdo · Bob')
    }
    if (mode === 'CP07') {
      await reachPlazaHunt(page)
      await walkTo(page, 'x', 17)
      await walkTo(page, 'z', -268)
      const bounds = (await page.locator('canvas').boundingBox())!
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      await page.mouse.down()
      await page.mouse.move(bounds.x + bounds.width / 2 + 165, bounds.y + bounds.height / 2)
      await page.mouse.up()
    }
    if (mode === 'CP11') {
      await page.keyboard.press('KeyM')
      const dialog = page.getByRole('dialog', { name: 'GPS regional' })
      await dialog.getByLabel('Destino').selectOption('raven-falls')
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(page.locator('#viewport canvas')).toBeFocused()
    }
    const stats = await page.evaluate(async ({ sampleMs, warmupMs, mode }) => {
      const canvas = document.querySelector('canvas')!
      const metrics = document.querySelector<HTMLElement>('#metrics')!
      const gl = canvas.getContext('webgl2')!
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      const intervals: number[] = []
      let draws = 0
      let triangles = 0
      let sectors = 0
      const cities = new Set<string>()
      let streamGaps = 0
      let stoppedAtEnd = false

      // Aquecimento estacionário para começar cada amostra na mesma posição.
      await new Promise(resolve => setTimeout(resolve, warmupMs))
      const key = (type: 'keydown' | 'keyup', code: string) =>
        canvas.dispatchEvent(new KeyboardEvent(type, { code }))
      let inspectAt: ReturnType<typeof setTimeout> | undefined
      let turnAt: ReturnType<typeof setTimeout> | undefined
      if (mode === 'CP05') {
        document.querySelector<HTMLButtonElement>('#combat-action')!.click()
        key('keydown', 'KeyZ')
        key('keydown', 'Space')
        turnAt = setTimeout(() => key('keyup', 'Space'), 720)
      } else if (mode === 'CP00') document.querySelector<HTMLButtonElement>('#pause')!.click()
      else if (mode !== 'CP07') {
        canvas.focus()
        key('keydown', 'KeyW')
        if (mode === 'CP06') {
          key('keydown', 'KeyA')
          turnAt = setTimeout(() => key('keyup', 'KeyA'), 550)
          inspectAt = setTimeout(() => {
            key('keydown', 'KeyI')
            key('keydown', 'KeyW')
          }, 680)
        }
        if (mode === 'CP01') {
          key('keydown', 'KeyD')
          turnAt = setTimeout(() => key('keyup', 'KeyD'), 1450)
        }
      }
      await new Promise<void>(resolve => {
        requestAnimationFrame(start => {
          let last = start
          function sample(now: number) {
            intervals.push(now - last)
            last = now
            draws = Math.max(draws, Number(metrics.dataset.calls))
            triangles = Math.max(triangles, Number(metrics.dataset.triangles))
            sectors = Math.max(sectors, Number(metrics.dataset.sectors))
            if (mode === 'CP11') {
              const city = metrics.dataset.city
              if (city && city !== 'highway') cities.add(city)
              if (metrics.dataset.ready === 'false') streamGaps += 1
              if (!stoppedAtEnd && Number(metrics.dataset.carZ) <= -1460) {
                stoppedAtEnd = true
                key('keyup', 'KeyW')
              }
            }
            if (now - start >= sampleMs) resolve()
            else requestAnimationFrame(sample)
          }
          requestAnimationFrame(sample)
        })
      })
      clearTimeout(turnAt)
      clearTimeout(inspectAt)
      key('keyup', 'KeyA')
      key('keyup', 'KeyW')
      key('keyup', 'KeyD')
      key('keyup', 'Space')
      key('keyup', 'KeyZ')
      intervals.sort((a, b) => a - b)
      const percentile = (fraction: number) => intervals[Math.ceil(intervals.length * fraction) - 1]!
      const round = (value: number) => Number(value.toFixed(2))
      const slowest = intervals.slice(-Math.ceil(intervals.length * 0.01))
      const heap = performance as Performance & { memory?: { usedJSHeapSize: number } }
      return {
        gpu,
        buffer: [canvas.width, canvas.height],
        frames: intervals.length,
        visitedCities: mode === 'CP11' ? Array.from(cities) : undefined,
        streamGaps: mode === 'CP11' ? streamGaps : undefined,
        gpsArrived: mode === 'CP11' ? !metrics.dataset.gpsNext : undefined,
        recordedClues: mode === 'CP06' ? Number(metrics.dataset.clues) : null,
        hunt: mode === 'CP07' ? metrics.dataset.hunt : null,
        combat: mode === 'CP05' ? metrics.dataset.combat : null,
        remainingFuel: mode === 'CP03' ? Number(metrics.dataset.fuel) : null,
        routeCheckpoints: mode === 'CP02' || mode === 'CP03' ? Number(metrics.dataset.route) : null,
        fpsMedian: round(1000 / percentile(0.5)),
        frameP95Ms: round(percentile(0.95)),
        frameP99Ms: round(percentile(0.99)),
        fpsOnePercentLow: round(1000 / (slowest.reduce((sum, value) => sum + value, 0) / slowest.length)),
        sampledMaxDrawCalls: draws,
        sampledMaxTriangles: triangles,
        sampledMaxSectors: sectors,
        heapUsedBytes: heap.memory?.usedJSHeapSize ?? null,
      }
    }, { sampleMs, warmupMs: warmup, mode })
    expect(stats.frames).toBeGreaterThan(0)
    expect(stats.sampledMaxDrawCalls).toBeGreaterThan(0)
    if (mode === 'CP02' && sampleMs >= 8000) expect(stats.routeCheckpoints).toBe(2)
    if (mode === 'CP03' && sampleMs >= 38_000) expect(stats.routeCheckpoints).toBe(3)
    if (mode === 'CP11' && sampleMs >= 120_000) {
      expect(stats.visitedCities).toEqual(['blackwood', 'silent-creek', 'raven-falls'])
      expect(stats.streamGaps).toBe(0)
      expect(stats.gpsArrived).toBe(true)
    }
    if (mode === 'CP05') expect(stats.combat).toBe('active')
    if (mode === 'CP07') expect(stats.hunt).toBe('demonio')
    if (mode === 'CP06' && sampleMs >= 800) expect(stats.recordedClues).toBe(1)
    const devtools = await page.context().newCDPSession(page)
    const beforeCollection = (await devtools.send('Runtime.getHeapUsage')).usedSize
    await devtools.send('HeapProfiler.collectGarbage')
    const afterCollection = (await devtools.send('Runtime.getHeapUsage')).usedSize
    await devtools.detach()
    console.log(JSON.stringify({
      mode, browser: browser.version(), sampleMs, warmupMs: warmup, ...stats,
      heapBeforeCollectionBytes: beforeCollection, heapAfterCollectionBytes: afterCollection,
    }))
  })
}
