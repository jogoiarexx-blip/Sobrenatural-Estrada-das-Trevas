import { expect, test } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'

test('o GPS indica os três bairros e o mercado só carrega na entrada', async ({ page }) => {
  test.setTimeout(75000)
  const rooms: string[] = []
  page.on('request', req => {
    if (req.url().endsWith('-interior.json')) rooms.push(req.url())
  })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await expect(metrics).toHaveAttribute('data-traffic', '1')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.press('KeyM')
  for (const [id, hint] of [['pousada', 'Descanso'], ['garagem', 'Combustível'], ['mercado', 'Comércio']] as const) {
    await page.locator('#gps-destination').selectOption(id)
    await expect(page.locator('#gps-status')).toContainText(hint)
  }
  await page.locator('#gps-close').click()
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -139.5)
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6500 }).toBeLessThanOrEqual(.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walkTo(page, 'z', -170)
  await walkTo(page, 'x', 26, true)
  await walkTo(page, 'z', -174.7)
  await expect(metrics).toHaveAttribute('data-parked', '2')
  await expect(metrics).toHaveAttribute('data-residents', /[1-9]/)
  await expect(page.getByRole('button', { name: 'Entrar no local: Mercado dos Cedros' })).toBeEnabled()
  expect(rooms).toHaveLength(0)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'mercado')
  await expect(metrics).toHaveAttribute('data-parked', '0')
  await expect(metrics).toHaveAttribute('data-residents', '0')
  await page.keyboard.press('KeyL')
  const services = page.getByRole('dialog', { name: 'Serviços de Blackwood' })
  await services.getByRole('button', { name: 'Comprar Ração de viagem' }).click()
  await expect(services.locator('#services-wallet')).toContainText('$485,00')
  await services.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  expect(rooms).toHaveLength(1)
  expect(rooms[0]).toMatch(/mercado-interior.json$/)
})
