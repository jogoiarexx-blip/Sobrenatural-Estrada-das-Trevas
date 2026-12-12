import { changeQuality } from '../fixtures/quality'
import { expect, test } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'

test('um atlas atende cidade, perfis e interior sem erros de shader', async ({ page }) => {
  test.setTimeout(60000)
  const errors: string[] = []
  let loads = 0
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('request', request => { if (request.url().endsWith('/materials.webp')) loads++ })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-atlas', 'ready')
  for (const value of ['high','medium','low']) {
    await changeQuality(page, value)
    await expect(metrics).toHaveAttribute('data-ready', 'true')
  }
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -98.5)
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6500 }).toBeLessThanOrEqual(.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walkTo(page, 'z', -124.7)
  await walkTo(page, 'x', 19, true)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  expect(loads).toBe(1)
  expect(errors).toEqual([])
})

test('sem atlas ainda é possível jogar com as cores originais', async ({ page }) => {
  await page.route('**/materials.webp', route => route.abort())
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-atlas', 'off')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('canvas').focus()
  await walkTo(page, 'z', -4)
})
