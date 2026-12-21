import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'

async function destination(page: Page, name: string) {
  await page.keyboard.press('KeyM')
  const dialog = page.getByRole('dialog', { name: 'GPS regional' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Destino').selectOption({ label: name })
  await expect(dialog.locator('#gps-status')).toContainText(name)
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.locator('#viewport canvas')).toBeFocused()
}

async function park(page: Page, z: number, timeout: number) {
  const metrics = page.locator('#metrics')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(target => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < target,
      z + 20.5, { timeout })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), {
    timeout: 6000,
  }).toBeLessThanOrEqual(0.35)
}

test('conecta as três cidades, abre os interiores sob demanda e persiste visitas e abastecimento', async ({ page }) => {
  test.setTimeout(190_000)
  const arrivals: string[] = []
  const errors: string[] = []
  page.on('request', request => {
    const match = request.url().match(/\/(silent-creek|raven-falls)\/([a-z-]+)-interior\.json$/)
    if (match?.[2]) arrivals.push(match[2])
  })
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await expect(metrics).toHaveAttribute('data-city', 'blackwood')
  await metrics.evaluate(node => {
    node.dataset.gaps = '0'
    new MutationObserver(() => {
      if (node.dataset.ready === 'false') node.dataset.gaps = String(Number(node.dataset.gaps) + 1)
    }).observe(node, { attributes: true, attributeFilter: ['data-ready'] })
  })
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  await boardHunter(page, 'jim', 'driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Traseiro esquerdo · Bob', { timeout: 12_000 })
  await destination(page, 'Silent Creek')
  await park(page, -919, 78_000)
  await expect(metrics).toHaveAttribute('data-city', 'silent-creek')
  await expect(page.locator('#route-text')).toHaveText('Chegada a Silent Creek')
  expect(arrivals).toEqual([])
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  // Cross behind the stopped sedan first. Braking distance varies with
  // frame time, so the straight path at the bar's z can intersect the car.
  await walkTo(page, 'z', Math.max(-926.7, Number(await metrics.getAttribute('data-car-z')) + 4.8), true)
  await walkTo(page, 'x', 9, true)
  await walkTo(page, 'z', -926.7, true)
  await walkTo(page, 'x', 17, true)
  await expect(page.getByRole('button', { name: 'Entrar no local: Bar do Riacho' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'bar')
  await expect(metrics).toHaveAttribute('data-sam-area', 'bar', { timeout: 15_000 })
  await page.keyboard.press('KeyL')
  const services = page.getByRole('dialog', { name: /Serviços/ })
  await expect(services.getByRole('button', { name: 'Comprar Kit médico' })).toBeEnabled()
  await services.getByRole('button', { name: 'Comprar Kit médico' }).click()
  await expect(services.locator('#services-status')).toHaveText('Operação concluída.')
  await services.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await walkTo(page, 'z', Number(await metrics.getAttribute('data-car-z')), true)
  await walkTo(page, 'x', 7.4, true)
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Traseiro esquerdo · Bob', { timeout: 15_000 })
  await destination(page, 'Raven Falls')
  // Leave enough space in front of the car even when coasting starts a few
  // frames late. The workshop wall begins at z = -1437.
  await park(page, -1427, 48_000)
  await expect(metrics).toHaveAttribute('data-city', 'raven-falls')
  await expect(page.locator('#route-text')).toHaveText('Chegada a Raven Falls')

  await page.keyboard.press('KeyL')
  await services.getByRole('button', { name: /Encher tanque/ }).click()
  await expect(services.locator('#services-status')).toHaveText('Abastecido · 2250 m de autonomia.')
  await services.getByRole('button', { name: 'Fechar' }).click()
  await expect(metrics).toHaveAttribute('data-fuel', '1800000')
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  // Cross the clear part of the lot before approaching the door on foot.
  await walkTo(page, 'z', -1434.65)
  await walkTo(page, 'x', 17, true)
  await walkTo(page, 'z', -1435.7)
  await expect(page.locator('#place-action')).toContainText('Oficina da Cascata')
  await expect(page.locator('#place-action')).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'oficina-raven')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  expect(arrivals).toEqual(['bar', 'oficina-raven'])
  expect(errors).toEqual([])
  await expect(metrics).toHaveAttribute('data-gaps', '0')
  await expect(metrics).toHaveAttribute('data-xp', '140')

  await page.reload()
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 45000 })
  await expect(metrics).toHaveAttribute('data-xp', '140')
  await expect(metrics).toHaveAttribute('data-fuel', '1800000')
  await expect(page.locator('#campaign-wallet')).toContainText('$410,00')
})
