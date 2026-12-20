import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function openPractice(page: Page, keyboard = false) {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  const start = page.getByRole('button', { name: 'Treino de combate' })
  // In headless Chromium, locking after a click can send the cursor back to
  // (0, 0) as a relative mouse movement. Keep the keyboard path mouse-free.
  if (keyboard) {
    await expect(page.locator('#metrics')).toHaveAttribute('data-jim-model', 'ready', { timeout: 45_000 })
    await start.press('Enter')
  } else await start.click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-combat', 'active')
}

test('mira, acerto, recarga, troca de arma e esquiva atualizam o HUD', async ({ page }) => {
  test.setTimeout(90_000)
  await openPractice(page, true)
  const metrics = page.locator('#metrics')
  await page.keyboard.down('KeyZ')
  await expect(page.locator('#combat-reticle')).toBeVisible()
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await expect(metrics).toHaveAttribute('data-yaw', '0.00')
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  await page.keyboard.down('Space')
  try {
    // Check both values in the same frame, including on software WebGL.
    await page.waitForFunction(() => {
      const { ammo, echoHp } = document.querySelector<HTMLElement>('#metrics')!.dataset
      return Number(ammo) < 8 && /^(48|24|0),96$/.test(echoHp ?? '')
    }, undefined, { timeout: 15_000 })
  } finally { await page.keyboard.up('Space') }
  await page.keyboard.up('KeyZ')
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  const before = Number(await metrics.getAttribute('data-ammo'))
  await page.keyboard.down('KeyT')
  await expect(page.locator('#combat-ammo')).toContainText('Recarregando')
  await page.keyboard.up('KeyT')
  await expect(metrics).toHaveAttribute('data-ammo', '8')
  await expect(metrics).toHaveAttribute('data-reserve', String(24 - (8 - before)))
  await page.keyboard.down('Digit5')
  await expect(page.locator('#combat-ammo')).toContainText('Escopeta espectral')
  await page.keyboard.up('Digit5')
  await expect(metrics).toHaveAttribute('data-ammo', '4')
  await page.keyboard.down('KeyD')
  await page.keyboard.down('Space')
  try { await expect(metrics).toHaveAttribute('data-dodge', 'true') }
  finally {
    await page.keyboard.up('Space')
    await page.keyboard.up('KeyD')
  }
  await expect.poll(async () => Number(await metrics.getAttribute('data-energy'))).toBeLessThan(100)
  await expect(metrics).toHaveAttribute('data-dodge', 'false')
})

test('a prática causa dano ao caçador e restaura os PV quando encerrada', async ({ page }) => {
  await openPractice(page)
  const metrics = page.locator('#metrics')
  await expect.poll(async () => Number(await metrics.getAttribute('data-jim-hp')), { timeout: 13_000 }).toBeLessThan(100)
  await page.getByRole('button', { name: 'Encerrar combate' }).click()
  await expect(metrics).toHaveAttribute('data-combat', 'idle')
  await expect(metrics).toHaveAttribute('data-jim-hp', '100')
  await expect(page.getByRole('button', { name: 'Treino de combate' })).toBeEnabled()
})

test('gatilhos de gamepad simulado miram e disparam a arma de treino', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  await openPractice(page)
  await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.buttons[6]!, { value: 1 }))
  await expect(page.locator('#combat-reticle')).toBeVisible()
  await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.buttons[7]!, { value: 1 }))
  await expect.poll(async () => Number(await page.locator('#metrics').getAttribute('data-ammo'))).toBeLessThan(8)
})

test('golpe corpo a corpo atinge o eco após a preparação da animação', async ({ page }) => {
  await openPractice(page)
  const metrics = page.locator('#metrics')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => {
      const state = document.querySelector<HTMLElement>('#metrics')!.dataset
      const z = Number(state.echoes?.split(';')[0]?.split(',')[1])
      return Number(state.z) - z < 1.75
    }, undefined, { timeout: 9500 })
  } finally { await page.keyboard.up('KeyW') }
  await page.keyboard.down('KeyC')
  try { await expect(metrics).toHaveAttribute('data-echo-hp', /^42,/) }
  finally { await page.keyboard.up('KeyC') }
  await expect(metrics).toHaveAttribute('data-ammo', '8')
})

test('vence a rodada ajustando a mira com o mouse', async ({ page }) => {
  // This scenario drags to absolute viewport coordinates without pointer lock.
  await page.addInitScript(() => { Object.defineProperty(Element.prototype, 'requestPointerLock', { value: undefined }) })
  await openPractice(page)
  const canvas = page.locator('canvas')
  const bounds = (await canvas.boundingBox())!
  const center = bounds.x + bounds.width / 2
  const y = bounds.y + bounds.height / 2
  let cursor = center
  const metrics = page.locator('#metrics')
  await page.mouse.move(cursor, y)
  await page.mouse.down({ button: 'right' })
  try {
    await expect(page.locator('#combat-reticle')).toBeVisible()
    for (let count = 0; count < 14; count += 1) {
      const state = await metrics.evaluate(element => ({ ...element.dataset }))
      if (state.combat === 'cleared') break
      const live = state.echoes?.split(';').map(echo => echo.split(',').map(Number)).find(echo => echo[2]! > 0)
      if (!live) break
      const desired = Math.atan2(Number(state.x) - live[0]!, Number(state.z) - live[1]!)
      const delta = Math.atan2(Math.sin(desired - Number(state.yaw)), Math.cos(desired - Number(state.yaw)))
      const move = -delta / 0.006
      if (cursor + move < bounds.x + 15 || cursor + move > bounds.x + bounds.width - 15) {
        await page.mouse.up({ button: 'right' })
        await page.mouse.move(center, y)
        await page.mouse.down({ button: 'right' })
        cursor = center
      }
      cursor = Math.max(bounds.x + 15, Math.min(bounds.x + bounds.width - 15, cursor + move))
      await page.mouse.move(cursor, y)
      const ammo = Number(state.ammo)
      if (ammo === 0) {
        await page.keyboard.down('KeyT')
        await expect(page.locator('#combat-ammo')).toContainText('Recarregando')
        await page.keyboard.up('KeyT')
        await expect.poll(async () => Number(await metrics.getAttribute('data-ammo'))).toBeGreaterThan(0)
      } else {
        await page.mouse.down({ button: 'left' })
        try {
          await expect.poll(async () => Number(await metrics.getAttribute('data-ammo'))).toBeLessThan(ammo)
        } finally { await page.mouse.up({ button: 'left' }) }
      }
    }
  } finally { await page.mouse.up({ button: 'right' }) }
  await expect(metrics).toHaveAttribute('data-combat', 'cleared')
  await expect(page.locator('#combat-message')).toContainText('Os dois ecos foram dissipados')
})
