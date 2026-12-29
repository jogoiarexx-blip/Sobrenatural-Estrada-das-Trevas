import { expect, test } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { reachPlazaHunt } from '../fixtures/hunt-route'
import { approachBunker, nearBunker } from '../fixtures/bunker'
import { walkTo } from '../fixtures/walk'
import { seedCampaign } from '../fixtures/campaign-save'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { weatherAt } from '../../src/world/environment/cycle'

const requestedMs = process.env.CP00_SAMPLE_MS
const warmupMs = Number(process.env.CP00_WARMUP_MS ?? 2000)

for (const mode of ['CP00', 'CP01', 'CP02', 'CP03', 'CP04', 'CP05', 'CP06', 'CP07', 'CP11', 'CP12', 'CP13', 'CP14'] as const) {
  test(`relatório ${mode} com perfil baixo e viewport 720p`, async ({ page, browser }) => {
    const runtimeErrors:string[]=[]
    page.on('pageerror',error=>runtimeErrors.push(error.message))
    const regional = mode === 'CP11' || mode === 'CP12'
    const longSample = regional || mode === 'CP13' || mode === 'CP14'
    const sampleMs = Number(requestedMs ?? (longSample ? 120_000 : mode === 'CP03' ? 38_000 : 8000))
    const warmup = longSample && !process.env.CP00_WARMUP_MS ? 30_000 : warmupMs
    test.setTimeout(warmup + sampleMs + (mode === 'CP07' || mode === 'CP14' && process.env.CP17S_COMPARE ? 80_000 : 30_000))
    await page.emulateMedia({ reducedMotion: mode === 'CP12' ? 'no-preference' : 'reduce' })
    if (mode === 'CP13') {
      const eligible = applyCampaign(newCampaign(1050), { type: 'fixed-settle', species: 'fantasma' })
      await seedCampaign(page, applyCampaign(eligible, { type: 'property', action: { kind: 'unlock', site: 'bunker' } }))
    } else if (mode === 'CP12') {
      const seed = Array.from({ length: 100 }, (_, i) => i).find(i =>
        weatherAt(i, 1280, 'woodland') === 'storm' && weatherAt(i, 1280, 'farms') !== 'clear')!
      await seedCampaign(page, { ...newCampaign(seed), world: { minute: 1280, roadside: 0 } })
    } else if (mode === 'CP03' || mode === 'CP04' || mode === 'CP06' || mode === 'CP07' || mode === 'CP11' || mode === 'CP14') {
      await seedCampaign(page, newCampaign(1050))
    }
    if (mode==='CP13') await nearBunker(page)
    const blackwood = mode !== 'CP00' && mode !== 'CP01' && mode !== 'CP02'
    const route = blackwood ? './?jogar=1' : mode === 'CP00' ? './?modo=cp00' : './?modo=treino'
    const compareOrm = mode === 'CP14' && process.env.CP17S_COMPARE
    if (compareOrm === 'fallback') await page.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.getImageData
      CanvasRenderingContext2D.prototype.getImageData = function (...args: Parameters<typeof original>) {
        if (this.canvas.width === 2048 && this.canvas.height === 2048) throw new Error('Extração indisponível')
        return original.apply(this, args)
      }
    })
    await page.goto(route + (process.env.CP17R_DIAGNOSTICS === '1' ? '&diagnostico=1' : ''))
    await expect(page.getByRole('status')).toHaveText(blackwood ? 'Blackwood pronta.' : mode === 'CP00' ? 'Cena técnica CP00 pronta.' : 'Área de treino pronta.')
    await expect.poll(async () => Number(await page.locator('#metrics').getAttribute('data-calls'))).toBeGreaterThan(0)
    await page.bringToFront()
    if (mode === 'CP03' || regional) {
      await page.locator('#team-menu summary').click()
      await page.getByRole('button', { name:'Trio', exact:true }).click()
    }
    if (mode === 'CP02' || mode === 'CP03' || regional) await boardHunter(page, 'jim', 'driver')
    if (mode === 'CP03' || regional) {
      await expect(page.locator('#vehicle-occupancy')).toContainText('Dianteiro · Sam', { timeout: 11_000 })
      await expect(page.locator('#vehicle-occupancy')).toContainText('Traseiro esquerdo · Bob')
    }
    if (mode==='CP03' && process.env.QA_CABIN_VIEW==='1') {
      await page.locator('canvas').focus()
      await page.keyboard.press('KeyY')
      await expect(page.locator('#metrics')).toHaveAttribute('data-cabin','driver')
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
    if (regional) {
      await page.keyboard.press('KeyM')
      const dialog = page.getByRole('dialog', { name: 'GPS regional' })
      await dialog.getByLabel('Destino').selectOption('raven-falls')
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(page.locator('#viewport canvas')).toBeFocused()
    }
    if (mode === 'CP13') {
      await page.locator('#viewport canvas').focus()
      await approachBunker(page)
      await page.keyboard.press('KeyG')
      await expect(page.locator('#metrics')).toHaveAttribute('data-room', 'bunker')
    }
    if (mode === 'CP14') {
      if (compareOrm) {
        const metrics = page.locator('#metrics')
        await expect(metrics).toHaveAttribute('data-jim-model', 'ready', { timeout: 45_000 })
        await expect(metrics).toHaveAttribute('data-jim-orm-format', compareOrm === 'fallback' ? 'rgba8' : 'rg8')
      }
      await page.locator('#viewport canvas').focus()
      // Cross before the first southbound sedan, then use the west shoulder.
      await walkTo(page, 'x', -7.5, true)
      await walkTo(page, 'z', -8, true)
      await expect(page.getByRole('button', { name: 'Conversar com Mara Voss' })).toBeEnabled()
    }
    const stats = await page.evaluate(async ({ sampleMs, warmupMs, mode, regional }) => {
      const canvas = document.querySelector('canvas')!
      const metrics = document.querySelector<HTMLElement>('#metrics')!
      const gl = canvas.getContext('webgl2')!
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      const intervals: number[] = []
      let draws = 0
      let triangles = 0
      let sectors = 0
      let cachedSectors = 0, cacheBytes = 0
      const cities = new Set<string>()
      let streamGaps = 0
      let maxGeometries=0,maxTextures=0,maxPrograms=0,maxBacklog=0,maxWorkMs=0,maxUrgent=0
      const resourceSamples:{ms:number;geometries:number;textures:number;programs:number;heap:number|null;cache:number}[]=[]
      let nextResourceSample=0
      let stoppedAtEnd = false
      let rainyFrames = 0
      const weather = new Set<string>()

      const events = ['bufferChanges','hitches','hitchesAfterResize','hitchesAfterStreaming']
      const readEvent = (key:string) => Number(metrics.dataset[key]) || 0
      // Aquecimento estacionário para começar cada amostra na mesma posição.
      await new Promise(resolve => setTimeout(resolve, warmupMs))
      const baseline = events.map(readEvent)
      const readDiagnostics = () => metrics.dataset.frameDiagnostics
        ? JSON.parse(metrics.dataset.frameDiagnostics) as {sampled:number;slow:number;maxIntervalMs:number;recent:unknown[]}
        : undefined
      const baselineDiagnostics = readDiagnostics()
      // Collect only timing, in the test page. No observer in the shipped game.
      const stalls: { start: number; end: number }[] = []
      const tasks: PerformanceEntry[] = []
      const observer = PerformanceObserver.supportedEntryTypes.includes('longtask')
        ? new PerformanceObserver(list => tasks.push(...list.getEntries())) : undefined
      observer?.observe({ type: 'longtask' })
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
      else if (mode === 'CP13' || mode === 'CP14') key('keydown', 'KeyQ')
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
            if (now - last > 100) stalls.push({ start: last, end: now })
            intervals.push(now - last)
            last = now
            draws = Math.max(draws, Number(metrics.dataset.calls))
            triangles = Math.max(triangles, Number(metrics.dataset.triangles))
            sectors = Math.max(sectors, Number(metrics.dataset.sectors))
            maxGeometries=Math.max(maxGeometries,Number(metrics.dataset.geometries)||0)
            maxTextures=Math.max(maxTextures,Number(metrics.dataset.textures)||0)
            maxPrograms=Math.max(maxPrograms,Number(metrics.dataset.programs)||0)
            maxBacklog=Math.max(maxBacklog,Number(metrics.dataset.streamBacklog)||0)
            maxUrgent=Math.max(maxUrgent,Number(metrics.dataset.streamUrgent)||0)
            maxWorkMs=Math.max(maxWorkMs,Number(metrics.dataset.streamWorkMs)||0)
            cachedSectors = Math.max(cachedSectors, Number(metrics.dataset.cachedSectors) || 0)
            cacheBytes = Math.max(cacheBytes, Number(metrics.dataset.sectorCacheBytes) || 0)
            if (regional) {
              if (metrics.dataset.rain === 'true') rainyFrames += 1
              if (metrics.dataset.weather) weather.add(metrics.dataset.weather)
              const city = metrics.dataset.city
              if (city && city !== 'highway') cities.add(city)
              if (metrics.dataset.ready === 'false') streamGaps += 1
              if (!stoppedAtEnd && Number(metrics.dataset.carZ) <= -1460) {
                stoppedAtEnd = true
                key('keyup', 'KeyW')
              }
            }
            if(now-start>=nextResourceSample || now-start>=sampleMs){
              const memory=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory
              resourceSamples.push({ms:Math.round(now-start),
                geometries:Number(metrics.dataset.geometries)||0,textures:Number(metrics.dataset.textures)||0,
                programs:Number(metrics.dataset.programs)||0,heap:memory?.usedJSHeapSize??null,
                cache:Number(metrics.dataset.cachedSectors)||0})
              nextResourceSample=now-start+15000
            }
            if (now - start >= sampleMs) resolve()
            else requestAnimationFrame(sample)
          }
          requestAnimationFrame(sample)
        })
      })
      if (observer) {
        tasks.push(...observer.takeRecords())
        observer.disconnect()
      }
      clearTimeout(turnAt)
      clearTimeout(inspectAt)
      key('keyup', 'KeyA')
      key('keyup', 'KeyW')
      key('keyup', 'KeyD')
      key('keyup', 'KeyQ')
      key('keyup', 'Space')
      key('keyup', 'KeyZ')
      intervals.sort((a, b) => a - b)
      const percentile = (fraction: number) => intervals[Math.ceil(intervals.length * fraction) - 1]!
      const round = (value: number) => Number(value.toFixed(2))
      const slowest = intervals.slice(-Math.ceil(intervals.length * 0.01))
      const heap = performance as Performance & { memory?: { usedJSHeapSize: number } }
      const diagnostics = readDiagnostics()
      const diagnosticSlow = diagnostics && diagnostics.slow - (baselineDiagnostics?.slow ?? 0)
      return {
        gpu,
        frameDiagnostics: diagnostics ? {
          sampled: diagnostics.sampled - (baselineDiagnostics?.sampled ?? 0),
          slow: diagnosticSlow,
          sessionMaxIntervalMs: diagnostics.maxIntervalMs,
          recent: diagnosticSlow ? diagnostics.recent.slice(-diagnosticSlow) : [],
        } : null,
        mainThread: observer ? {
          longTasks: tasks.length,
          longestMs: round(tasks.reduce((max, task) => Math.max(max, task.duration), 0)),
          stallsWithLongTask: stalls.filter(frame => tasks.some(task =>
            task.startTime < frame.end && task.startTime + task.duration > frame.start)).length,
        } : null,
        frameEvents: Object.fromEntries(events.map((name,i) => [name,readEvent(name) - baseline[i]!])),
        jimOrmFormat: metrics.dataset.jimOrmFormat,
        jimTextureBytes: Number(metrics.dataset.jimTextureBytes) || 0,
        launchMs: Number(metrics.dataset.launchMs) || 0,
        shaderWarmup:metrics.dataset.shaderWarmup,
        shaderWarmupMs:Number(metrics.dataset.shaderWarmupMs)||0,
        maxGeometries,maxTextures,maxPrograms,maxBacklog,maxWorkMs,resourceSamples,
        buffer: [canvas.width, canvas.height],
        frames: intervals.length,
        visitedCities: regional ? Array.from(cities) : undefined,
        streamGaps: regional ? streamGaps : undefined,
        streamStops: regional ? Number(metrics.dataset.streamStops)||0 : undefined,
        streamUrgent: maxUrgent,
        streamCancelled: Number(metrics.dataset.streamCancelled)||0,
        streamCacheHits: Number(metrics.dataset.streamCacheHits)||0,
        gpsArrived: regional ? !metrics.dataset.gpsNext : undefined,
        rain: mode === 'CP12' ? rainyFrames : undefined,
        weather: mode === 'CP12' ? Array.from(weather) : undefined,
        frameMaxMs: round(intervals.at(-1)!),
        framesOver100Ms: intervals.filter(n => n > 100).length,
        contact: mode === 'CP14' ? !document.querySelector<HTMLButtonElement>('#contact-action')?.hidden : undefined,
        room: mode === 'CP13' ? metrics.dataset.room : undefined,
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
        sampledMaxCachedSectors: cachedSectors,
        sampledMaxSectorCacheBytes: cacheBytes,
        heapUsedBytes: heap.memory?.usedJSHeapSize ?? null,
      }
    }, { sampleMs, warmupMs: warmup, mode, regional })
    if(regional && sampleMs>=120_000) console.log(JSON.stringify({soak:true,mode,...stats,runtimeErrors}))
    expect(runtimeErrors).toEqual([])
    expect(stats.frames).toBeGreaterThan(0)
    expect(stats.sampledMaxDrawCalls).toBeGreaterThan(0)
    expect(stats.sampledMaxCachedSectors).toBeLessThanOrEqual(4)
    expect(stats.sampledMaxSectorCacheBytes).toBeLessThanOrEqual(16 * 1024 * 1024)
    if (mode === 'CP02' && sampleMs >= 8000) expect(stats.routeCheckpoints).toBe(2)
    if (mode === 'CP03' && sampleMs >= 38_000) expect(stats.routeCheckpoints).toBe(3)
    if (regional && sampleMs >= 120_000) {
      expect(stats.visitedCities).toEqual(['blackwood', 'silent-creek', 'raven-falls'])
      expect(stats.streamGaps).toBe(0)
      expect(stats.streamStops).toBe(0)
      expect(stats.gpsArrived).toBe(true)
      if (mode === 'CP12') {
        expect(stats.weather).toContain('storm')
        expect(stats.rain).toBeGreaterThan(0)
      }
    }
    if (mode === 'CP14') expect(stats.contact).toBe(true)
    if (mode === 'CP13') expect(stats.room).toBe('bunker')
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
