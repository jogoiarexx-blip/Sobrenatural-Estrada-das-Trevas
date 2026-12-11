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
