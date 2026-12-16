import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { boardHunter } from './driver'
import { walkTo } from './walk'

export async function parkAtPlaza(page: Page) {
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -239.5, undefined, { timeout: 35_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6500 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
}

export async function reachPlazaHunt(page: Page) {
  const metrics = page.locator('#metrics')
  await parkAtPlaza(page)
  // The stopping position varies with input latency. Clear the front of
  // the parked car before crossing from the driver's side to the plaza.
  const carZ = Number(await metrics.getAttribute('data-car-z'))
  await walkTo(page, 'z', carZ - 4.5)
  await walkTo(page, 'x', 9.5)
  await walkTo(page, 'z', -265)
  await walkTo(page, 'x', 15, true)
  await expect(page.getByRole('button', { name: 'Registrar vestígio' })).toBeVisible()
  if (process.env.QA_TRACKS) await page.screenshot({path:process.env.QA_TRACKS+'/seal.png'})
  await page.keyboard.press('KeyB')
  await expect(metrics).toHaveAttribute('data-hunt-evidence', '1')
  await walkTo(page, 'z', -270)
  await page.getByRole('button', { name: 'Registrar vestígio' }).click()
  await expect(metrics).toHaveAttribute('data-hunt-evidence', '3')
  await walkTo(page, 'x', 19)
  await page.getByRole('button', { name: 'Iniciar caçada' }).click()
  await expect(metrics).toHaveAttribute('data-hunt', 'demonio')
}
