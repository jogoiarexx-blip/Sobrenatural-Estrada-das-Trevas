import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } })

async function point(locator: Locator, id: number) {
  const bounds = (await locator.boundingBox())!
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, id }
}

test('toque move sem teclado, permite olhar e solta o movimento ao cancelar', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  const metrics = page.locator('#metrics')
  const stick = page.locator('#touch-stick')
  await expect(stick).toBeVisible()
  const session = await page.context().newCDPSession(page)
  const center = await point(stick, 1)
  const forward = { ...center, y: center.y - 30 }
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [forward] })
  await expect.poll(async () => Number(await metrics.getAttribute('data-z'))).toBeLessThan(7)
  const canvas = (await page.locator('#viewport canvas').boundingBox())!
  const eye = { x: canvas.x + canvas.width / 2, y: canvas.y + canvas.height / 2, id: 2 }
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [forward, eye] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [forward, { ...eye, x: eye.x + 55, y: eye.y - 30 }] })
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-yaw')))).toBeGreaterThan(.1)
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await page.waitForTimeout(350)
  const stopped = await metrics.getAttribute('data-z')
  await page.waitForTimeout(350)
  await expect(metrics).toHaveAttribute('data-z', stopped!)
  await session.detach()
})

test('dois dedos miram e disparam e o menu limpa os botões pressionados', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.getByRole('button', { name: 'Treino de combate', exact: true }).click()
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-combat', 'active')
  const controls = page.locator('#touch-controls')
  const aim = controls.getByRole('button', { name: 'Mira', exact: true })
  const fire = controls.getByRole('button', { name: 'Atirar', exact: true })
  const session = await page.context().newCDPSession(page)
  const a = await point(aim, 1), b = await point(fire, 2)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] })
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] })
  await expect.poll(async () => Number(await metrics.getAttribute('data-ammo'))).toBeLessThan(8)
  await page.locator('#pause').click()
  await expect(controls.locator('[data-action=aim]')).toHaveAttribute('aria-pressed', 'false')
  await expect(controls.locator('[data-action=fire]')).toHaveAttribute('aria-pressed', 'false')
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('#pause-resume').click()
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  await session.detach()
})

test('toque entra no carro, dirige e abre equipamentos em retrato', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  const metrics = page.locator('#metrics')
  const session = await page.context().newCDPSession(page)
  const center = await point(page.locator('#touch-stick'), 1)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...center, x: center.x + 30 }] })
  await expect(page.locator('#vehicle-action')).toBeEnabled()
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('#touch-controls [data-action=KeyF]').tap()
  await expect(metrics).toHaveAttribute('data-seat', 'driver')
  await expect(page.locator('#touch-controls [data-action=KeyC]')).toBeVisible()
  await expect(page.locator('#touch-controls [data-action=KeyN]')).toBeVisible()
  await expect(page.locator('#touch-controls [data-action=KeyH]')).toBeVisible()
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...center, y: center.y - 30 }] })
  await expect.poll(async () => Number(await metrics.getAttribute('data-car-speed'))).toBeGreaterThan(2)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.locator('#touch-controls [data-action=KeyY]').tap()
  await expect(page.locator('#equipment-wheel')).toBeVisible()
  await page.locator('#equipment-wheel [value=emf]').tap()
  await expect(page.locator('#investigation-tool')).toHaveValue('emf')
  await page.setViewportSize({ width: 320, height: 640 })
  const actions = (await page.locator('.touch-actions').boundingBox())!
  expect(actions.x).toBeGreaterThanOrEqual(0)
  expect(actions.x + actions.width).toBeLessThanOrEqual(320)
})

test('painéis de toque deixam barra, objetivo e equipe acessíveis em telas pequenas', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.',{timeout:30000})
  const controls = page.locator('#touch-controls')
  const intersects = (a:{x:number;y:number;width:number;height:number},b:typeof a) =>
    a.x < b.x+b.width && b.x < a.x+a.width && a.y < b.y+b.height && b.y < a.y+a.height
  for (const [width,height] of [[320,640],[390,844],[740,360],[844,390]] as const) {
    await page.setViewportSize({width,height})
    const box = async (selector:string) => (await page.locator(selector).boundingBox())!
    const actions=await box('.touch-actions'), toolbar=await box('#field-bar'), stick=await box('#touch-stick')
    const party=await box('#party-stack'), chapter=await box('#chapter-card')
    expect(intersects(actions,toolbar)).toBe(false)
    expect(intersects(stick,toolbar)).toBe(false)
    expect(intersects(party,chapter)).toBe(false)
    expect(intersects(party,stick)).toBe(false)
    expect(intersects(actions,stick)).toBe(false)
    expect(await controls.locator('button[data-action]:visible').count()).toBe(8)
  }
  await controls.getByRole('button',{name:'Apoio',exact:true}).tap()
  await expect(controls.getByRole('button',{name:'Foto / Rádio',exact:true})).toBeVisible()
  await controls.getByRole('button',{name:'Combate',exact:true}).tap()
  await expect(controls.getByRole('button',{name:'Mira',exact:true})).toBeVisible()
  await controls.getByRole('button',{name:'Explorar',exact:true}).tap()
  await controls.getByRole('button',{name:'Missão',exact:true}).tap()
  await expect(page.locator('#season-dialog')).toBeVisible()
  await expect(page.locator('#season-content')).toContainText('com Carro')
})
