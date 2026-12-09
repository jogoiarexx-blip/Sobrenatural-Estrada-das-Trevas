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
  } finally {
    await page.keyboard.up(key)
    if (sprint) await page.keyboard.up('Shift')
  }
}
