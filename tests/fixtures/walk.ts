import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export async function walkTo(page: Page, axis: 'x' | 'z', target: number, sprint = false) {
  const start = Number(await page.locator('#metrics').getAttribute(`data-${axis}`))
  if (Math.abs(target - start) < 0.35) return
  const sign = Math.sign(target - start)
  const key = axis === 'x' ? sign > 0 ? 'KeyD' : 'KeyA' : sign > 0 ? 'KeyS' : 'KeyW'
  if (sprint) await page.keyboard.down('Shift')
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(({ axis, target, sign }) =>
      sign * (Number(document.querySelector<HTMLElement>('#metrics')?.dataset[axis]) - target) >= -0.3,
    { axis, target, sign }, { timeout: 16_000 })
  } catch (error) {
    const metrics = page.locator('#metrics')
    throw new Error(`Caminhada ${axis}=${target} partindo de ${start}; posição final ${await metrics.getAttribute('data-x')},${await metrics.getAttribute('data-z')}; veículo ${await metrics.getAttribute('data-car-x')},${await metrics.getAttribute('data-car-z')}`, { cause: error })
  } finally {
    await page.keyboard.up(key)
    if (sprint) await page.keyboard.up('Shift')
  }
}

// Coasting may put the car across the straight line to reception. Cross the
// road beyond its hood, then align with the door from the open lot.
export async function approachMotel(page: Page) {
  const carZ = Number(await page.locator('#metrics').getAttribute('data-car-z'))
  await walkTo(page, 'z', carZ - 4.8)
  await walkTo(page, 'x', 9, true)
  await walkTo(page, 'z', -124.7)
  await walkTo(page, 'x', 19, true)
  await expect(page.getByRole('button', { name: 'Entrar no local: Motel Alvorada' })).toBeEnabled()
}
