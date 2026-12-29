import { expect, test } from '@playwright/test'

test('build sob subcaminho renderiza e carrega a textura uma vez', async ({ page }) => {
  const errors: string[] = []
  const assetRequests: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (path.includes('/assets/')) assetRequests.push(path)
  })
  await page.goto('./?modo=cp00')
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  await expect(page.locator('#launcher')).toBeHidden()
  await expect(page.locator('#metrics')).toHaveText(/[1-9]\d* draw calls · [1-9]\d* triângulos/)
  expect(assetRequests.every(path => path.startsWith('/sobrenatural/assets/'))).toBe(true)
  expect(assetRequests.filter(path => path.endsWith('ground-grain.webp'))).toHaveLength(1)
  expect(assetRequests.some(path => path.endsWith('catalog.json'))).toBe(true)
  expect(assetRequests.some(path => path.endsWith('cp00-sectors.json'))).toBe(true)
  expect(errors).toEqual([])
  expect(await page.locator('#metrics').getAttribute('data-frame-diagnostics')).toBeNull()
})

test('perfil altera resolução e pausa respeita preferência e teclado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./?modo=cp00')
  const pause = page.getByRole('button', { name: 'Retomar câmera' })
  await expect(pause).toHaveAttribute('aria-pressed', 'true')
  await pause.focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Pausar câmera' })).toHaveAttribute('aria-pressed', 'false')
  const canvas = page.locator('canvas')
  const low = await canvas.getAttribute('width')
  await page.getByLabel('Qualidade').selectOption('high')
  await expect.poll(async () => Number(await canvas.getAttribute('width'))).toBeGreaterThan(Number(low))
})

test('mostra mensagem quando um asset obrigatório está indisponível', async ({ page }) => {
  await page.route('**/ground-grain.webp', route => route.abort())
  await page.goto('./?modo=cp00')
  await expect(page.getByRole('status')).toHaveText('Não foi possível abrir a textura ground-grain.')
  await expect(page.getByRole('button', { name: 'Pausar câmera' })).toBeDisabled()
})

test('recupera contexto WebGL2 perdido', async ({ page }) => {
  await page.goto('./?modo=cp00')
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const extension = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!extension) throw new Error('Extensão WEBGL_lose_context indisponível no navegador de teste')
    canvas.addEventListener('webglcontextlost', () => {
      setTimeout(() => extension.restoreContext(), 500)
    }, { once: true })
    extension.loseContext()
  })
  await expect(page.getByRole('status')).toContainText('Contexto gráfico perdido')
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  await expect(page.locator('#metrics')).toHaveText(/[1-9]\d* draw calls/)
})

test('diagnóstico local é opcional, registra quadros lentos e ignora a pausa', async ({ page }) => {
  await page.goto('./?modo=cp00&diagnostico=1')
  await page.bringToFront()
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  const metrics = page.locator('#metrics')
  const snapshot = async () => JSON.parse(await metrics.getAttribute('data-frame-diagnostics') ?? '{}') as
    { sampled?: number; slow?: number; recent?: { intervalMs: number; stages: Record<string,number> }[] }
  await expect.poll(async () => (await snapshot()).sampled ?? 0).toBeGreaterThan(0)
  // Inject a main-thread delay solely in the test; do not mistake it for a GPU measurement.
  const before = (await snapshot()).slow ?? 0
  await page.evaluate(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => {
      const until = performance.now() + 95
      while(performance.now() < until) { /* intentional test delay */ }
      resolve()
    })
  }))
  await expect.poll(async () => (await snapshot()).slow ?? 0).toBeGreaterThan(before)
  const report = await snapshot()
  expect(report.recent?.length).toBeLessThanOrEqual(24)
  expect(report.recent?.some(item => item.intervalMs > 50 && Object.keys(item.stages).length === 6)).toBe(true)
  await page.getByRole('button', {name:'Pausar câmera'}).click()
  // Wait for the next publication of the snapshot, then verify it stays unchanged.
  await page.waitForTimeout(350)
  const paused = (await snapshot()).sampled
  await page.waitForTimeout(350)
  expect((await snapshot()).sampled).toBe(paused)
})

test('catálogo e região chegam mesmo com o módulo 3D em espera', async ({page}) => {
  test.setTimeout(60000)
  let release!: () => void
  const blocked = new Promise<void>(resolve => { release = resolve })
  const requested = new Set<string>()
  page.on('request', request => requested.add(new URL(request.url()).pathname.split('/').at(-1)!))
  await page.route('**/start-scene-*.js', async route => {
    await blocked
    await route.continue()
  })
  try {
    await page.goto('./?jogar=1', {waitUntil:'commit'})
    await expect.poll(() => Array.from(requested).some(name => name.startsWith('start-scene-'))).toBe(true)
    await expect.poll(() => requested.has('catalog.json') && requested.has('region.json')).toBe(true)
    await expect(page.locator('#viewport canvas')).toHaveCount(0)
  } finally { release() }
  await expect(page.locator('#status')).toHaveClass(/scene-ready/, {timeout:30000})
  await expect.poll(async () => Number(await page.locator('#metrics').getAttribute('data-launch-ms'))).toBeGreaterThan(0)
})
