import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { weatherAt } from '../../src/world/environment/cycle'
import { boardHunter } from '../fixtures/driver'
import { seedCampaign } from '../fixtures/campaign-save'
import { approachMotel } from '../fixtures/walk'

test('renderiza tempestade no exterior, protege o interior e salva a espera sem perder o contrato', async ({ page }) => {
  test.setTimeout(80_000)
  const seed = Array.from({ length: 100 }, (_, n) => n).find(n => weatherAt(n, 1280, 'woodland') === 'storm')!
  const start = newCampaign(seed)
  const accepted = applyCampaign(start, { type: 'accept', id: generateContract(seed, 1).id })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await seedCampaign(page, { ...accepted, world: { minute: 1280, roadside: 0 } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-weather', 'storm')
  await expect(metrics).toHaveAttribute('data-period', 'night')
  await expect(metrics).toHaveAttribute('data-rain', 'true')
  // Wetness advances on fixed simulation ticks, which can lag wall time on software WebGL.
  await expect.poll(async () => Number(await metrics.getAttribute('data-grip-weather') ?? '1'),
    { timeout: 15_000, intervals: [100, 250, 500] }).toBeLessThan(0.9)
  await expect(page.locator('#team-hud')).toContainText('Seguindo de perto')
  const pause = page.getByRole('button', { name: 'Pausar jogo' })
  await pause.click()
  const paused = await metrics.getAttribute('data-world-time')
  await page.waitForTimeout(1000)
  await expect(metrics).toHaveAttribute('data-world-time', paused!)
  await page.getByRole('button', { name: 'Retomar jogo' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(metrics).toHaveAttribute('data-rain', 'false')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(metrics).toHaveAttribute('data-rain', 'true')

  await boardHunter(page, 'jim', 'driver')
  await expect(metrics).toHaveAttribute('data-headlights','true')
  await expect(metrics).toHaveAttribute('data-flashlight','false')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -98.5,
      undefined, { timeout: 20_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6000 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await expect(metrics).toHaveAttribute('data-headlights','false')
  await approachMotel(page)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  await expect(metrics).toHaveAttribute('data-rain', 'false')
  await page.keyboard.press('KeyL')
  const services = page.getByRole('dialog', { name: 'Serviços de Blackwood' })
  await services.getByRole('button', { name: 'Aguardar até as 06h30' }).click()
  await expect(services.locator('#services-status')).toContainText('Horário atualizado')
  await services.getByRole('button', { name: 'Fechar' }).click()
  await expect(metrics).toHaveAttribute('data-period', 'dawn')
  await page.reload()
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 20000 })
  await expect(metrics).toHaveAttribute('data-period', 'dawn')
  await page.getByRole('button', { name: 'Diário e bestiário' }).click()
  await page.getByRole('button', { name: 'Contratos', exact: true }).click()
  await expect(page.locator('#campaign-progress')).toContainText('Aceito')
  expect(errors.filter(error => !error.includes('favicon'))).toEqual([])
})

test('recolhe a reserva de combustível do acostamento e mantém o recibo após recarregar', async ({ page }) => {
  test.setTimeout(95_000)
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -649.5,
      undefined, { timeout: 60_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  const action = page.getByRole('button', { name: /Veículo abandonado.*Recolher combustível/ })
  await expect(action).toBeEnabled({ timeout: 6500 })
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#viewport canvas')?.focus())
  await expect(metrics).toHaveAttribute('data-car-speed', '0.00')
  const fuel = Number(await metrics.getAttribute('data-fuel'))
  await expect.poll(async () => (await savedRoad(page)).fuel).toBe(fuel)
  await page.keyboard.press('KeyH')
  await expect(page.locator('#road-event-message')).toHaveText('Combustível de reserva recolhido.')
  await expect(metrics).toHaveAttribute('data-fuel', String(fuel + 180_000))
  await expect(action).toBeHidden()

  await page.reload()
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 20000 })
  await expect(metrics).toHaveAttribute('data-fuel', String(fuel + 180_000))
  expect((await savedRoad(page)).receipt).toBe(1)
})

function savedRoad(page: Page) {
  return page.evaluate(() => new Promise<{ receipt: number; fuel: number }>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const database = request.result
      const tx = database.transaction('campanha')
      const save = tx.objectStore('campanha').get('principal')
      save.onsuccess = () => resolve({ receipt: save.result.world?.roadside ?? 0, fuel: save.result.payload.economy.fuel })
      tx.oncomplete = () => database.close()
      tx.onabort = () => reject(tx.error)
    }
  }))
}
