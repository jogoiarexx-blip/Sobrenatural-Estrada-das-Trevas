import { expect, test } from '@playwright/test'

test('câmera de ombro • quatro direções, alinhamento, Z e perda de foco', async ({ page }) => {
  test.setTimeout(65000)
  // Absolute mouse events exercise the fallback used by restricted embeds.
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  })
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.getByRole('button', { name: 'Treino de combate' }).click()
  const metrics = page.locator('#metrics')
  const rotation = (axis: string) => expect.poll(async () => Number(await metrics.getAttribute('data-' + axis)))
  const shot = async (what: string) => {
    if (process.env.QA_RAVEN_CAPTURES) await page.screenshot({ path: process.env.QA_RAVEN_CAPTURES + '/' + what + '.png' })
  }
  await page.mouse.move(640, 360)
  await page.mouse.down({ button: 'right' })
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await page.mouse.move(640, 230, { steps: 5 })
  await rotation('pitch').toBeGreaterThan(.45)
  await rotation('yaw').toBeCloseTo(0)
  await shot('alto')
  await page.mouse.down()
  await expect(metrics).not.toHaveAttribute('data-ammo', '8')
  await page.mouse.up()
  await expect(metrics).toHaveAttribute('data-echo-hp', '72,96')
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await page.mouse.move(640, 510, { steps: 6 })
  await rotation('pitch').toBeLessThan(-.51)
  await shot('baixo')
  await page.mouse.move(780, 360)
  await rotation('yaw').toBeLessThan(-.7)
  await page.mouse.move(500, 360)
  await rotation('yaw').toBeGreaterThan(.7)
  await page.mouse.up({ button: 'right' })
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  await page.keyboard.down('KeyZ')
  await page.mouse.move(500, 250, { steps: 3 })
  await rotation('pitch').toBeGreaterThan(.3)
  await page.keyboard.press('Home')
  await rotation('pitch').toBe(0)
  await page.locator('#pause').focus()
  await page.keyboard.up('KeyZ')
  await expect(metrics).toHaveAttribute('data-aim', 'false')
})

test('controle e teclado • eixo vertical independente, limites e inversão salva', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  const tilt = (axis: number) => page.evaluate(n => { Object.assign(navigator.getGamepads()[0]!.axes, { 3: n }) }, axis)
  await tilt(-1)
  await expect(metrics).toHaveAttribute('data-pitch', '1.140')
  await tilt(1)
  await expect(metrics).toHaveAttribute('data-pitch', '-1.020')
  await tilt(0)
  await expect(metrics).toHaveAttribute('data-yaw', '0.00')
  await page.locator('#pause').click()
  await page.locator('#pause-settings').click()
  await page.locator('#settings-invert-y').check()
  await page.reload()
  // Initial pose metrics can appear while the loading overlay compiles shaders.
  // Wait for actual gameplay before holding the keyboard input.
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.',{timeout:25000})
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  await page.locator('#viewport canvas').focus()
  await page.keyboard.down('PageUp')
  await expect.poll(async () => Number(await metrics.getAttribute('data-pitch'))).toBeLessThan(-.18)
  await page.keyboard.up('PageUp')
  await page.keyboard.press('Home')
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  await page.keyboard.down('PageDown')
  await expect.poll(async () => Number(await metrics.getAttribute('data-pitch'))).toBeGreaterThan(.18)
  await page.keyboard.up('PageDown')
})

test('visão a pé • captura real, movimento relativo contínuo e saída segura', async ({ page }) => {
  // On software-rendered CI, CDP pointer lock operations can take longer between frames.
  test.setTimeout(75000)
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  const metrics = page.locator('#metrics')
  const locked = () => page.evaluate(() => document.pointerLockElement === document.querySelector('#viewport canvas'))
  // Headless CDP moves an absolute cursor back to (0, 0) on every event.
  // Send relative deltas into the actual locked canvas like a physical mouse.
  const move = (movementX: number, movementY: number, count = 1) => page.evaluate(({ movementX, movementY, count }) => {
    for (let i = 0; i < count; i++) document.pointerLockElement!.dispatchEvent(
      new MouseEvent('mousemove', { movementX, movementY, bubbles: true, buttons: 2 }))
  }, { movementX, movementY, count })
  await page.mouse.move(660, 327)
  await page.mouse.down({ button: 'right' })
  await expect.poll(locked).toBe(true)
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await expect(metrics).toHaveAttribute('data-yaw', '0.00')
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  await move(100, -8, 15)
  await expect(metrics).toHaveAttribute('data-yaw', '-2.72')
  await expect(metrics).toHaveAttribute('data-pitch', '0.480')
  await page.mouse.down()
  await page.mouse.up()
  await move(-50, 16, 15)
  await expect(metrics).toHaveAttribute('data-yaw', '1.78')
  await expect(metrics).toHaveAttribute('data-pitch', '-0.480')
  await page.mouse.up({ button: 'right' })
  await expect.poll(locked).toBe(false)
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  await page.keyboard.down('KeyZ')
  await expect.poll(locked).toBe(true)
  await page.evaluate(() => document.exitPointerLock())
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  await page.keyboard.up('KeyZ')
  await expect(metrics).toHaveAttribute('data-ammo', '8')
})

test('captura curta • soltar o cursor antes do primeiro aviso cancela Z até o próximo toque', async ({ page }) => {
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#viewport canvas').focus()
  // Model a lock that ended before the first change notification reached the game.
  // The browser still grants a real lock and delivers the release event.
  await page.evaluate(() => {
    document.addEventListener('pointerlockchange', event => event.stopImmediatePropagation(),
      { capture: true, once: true })
  })
  await page.keyboard.down('KeyZ')
  await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(true)
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  // Before the acquisition event, the browser can warp the pointer to the
  // origin. This is not an intentional camera movement.
  await page.evaluate(async () => {
    document.pointerLockElement!.dispatchEvent(
      new MouseEvent('mousemove', { movementX: -803, movementY: -240, bubbles: true }))
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    document.exitPointerLock()
  })
  await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(false)
  await expect(metrics).toHaveAttribute('data-yaw', '0.00')
  await expect(metrics).toHaveAttribute('data-pitch', '0.000')
  await page.keyboard.down('KeyZ') // auto-repeat from the same physical press
  await expect(metrics).toHaveAttribute('data-aim', 'false')
  await page.keyboard.up('KeyZ')
  await page.keyboard.down('KeyZ')
  await expect(metrics).toHaveAttribute('data-aim', 'true')
  await page.keyboard.up('KeyZ')
  await expect(metrics).toHaveAttribute('data-aim', 'false')
})
