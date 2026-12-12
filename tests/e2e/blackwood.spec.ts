import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'

async function value(page: Page, field: string): Promise<number> {
  return Number(await page.locator('#metrics').getAttribute(`data-${field}`))
}

async function walkTo(page: Page, field: 'x' | 'z', target: number) {
  const start = await value(page, field)
  if (Math.abs(start - target) <= 0.55) return
  const sign = Math.sign(target - start)
  const key = field === 'x' ? sign > 0 ? 'KeyD' : 'KeyA' : sign > 0 ? 'KeyS' : 'KeyW'
  await page.keyboard.down('Shift')
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(({ field, target, sign }) => {
      const actual = Number(document.querySelector<HTMLElement>('#metrics')?.dataset[field])
      return sign * (actual - target) > -0.33
    }, { field, target, sign }, { timeout: 16_000 })
  } finally {
    await page.keyboard.up(key)
    await page.keyboard.up('Shift')
  }
}

async function driveTo(page: Page, parkingZ: number) {
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(z =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < z, parkingZ + 20.5, { timeout: 38_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(await value(page, 'car-speed')), { timeout: 5500 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'foot')
}

// Braking distance varies with frame time. Cross ahead of the parked car
// before lining up with the doorway, leaving the collision checks active.
async function approachDoor(page: Page, x: number, z: number) {
  await walkTo(page, 'z', (await value(page, 'car-z')) - 4.8)
  await walkTo(page, 'x', Math.sign(x) * 9)
  await walkTo(page, 'z', z)
  await walkTo(page, 'x', x)
}

async function returnToCar(page: Page) {
  const carX = await value(page, 'car-x')
  const carZ = await value(page, 'car-z')
  await walkTo(page, 'x', carX - 3.45)
  await walkTo(page, 'z', carZ)
  await walkTo(page, 'x', carX - 1.95)
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'driver')
}

test('percorre Blackwood com passageiro, recupera falha e visita os três interiores', async ({ page }) => {
  test.setTimeout(145_000)
  const interiorRequests: string[] = []
  const uncaught: string[] = []
  page.on('pageerror', error => uncaught.push(error.message))
  page.on('request', request => {
    const match = request.url().match(/blackwood\/(motel|posto|cabana)-interior\.json$/)
    if (match?.[1]) interiorRequests.push(match[1])
  })
  let firstAttempt = true
  await page.route('**/blackwood/motel-interior.json', request => {
    if (!firstAttempt) return request.continue()
    firstAttempt = false
    return request.fulfill({ status: 503, body: 'Temporariamente indisponível' })
  })
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await metrics.evaluate(node => {
    node.dataset.visualGaps = '0'
    new MutationObserver(() => {
      if (node.dataset.ready === 'false') node.dataset.visualGaps = String(Number(node.dataset.visualGaps) + 1)
    }).observe(node, { attributes: true, attributeFilter: ['data-ready'] })
  })
  expect(interiorRequests).toEqual([])
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await boardHunter(page, 'sam', 'front')
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption('jim')
  await page.locator('canvas').focus()
  await expect(page.locator('#vehicle-occupancy')).toContainText('Dianteiro · Sam')

  await driveTo(page, -118.9)
  await approachDoor(page, 19, -124.7)
  await expect(page.getByRole('button', { name: 'Entrar no local: Motel Alvorada' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(page.locator('#place-status')).toHaveText('Não foi possível abrir Motel Alvorada. Tente novamente.')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await expect(page.getByRole('combobox', { name: 'Caçador', exact: true })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  await expect(page.getByRole('combobox', { name: 'Caçador', exact: true })).toBeDisabled()
  await walkTo(page, 'z', 1.2)
  await expect(page.getByRole('button', { name: 'Sair do interior' })).toBeDisabled()
  await walkTo(page, 'z', 3.2)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await returnToCar(page)

  await driveTo(page, -247.9)
  await approachDoor(page, -23, -253.7)
  await expect(page.getByRole('button', { name: 'Entrar no local: Posto Pinheiro' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'posto')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await returnToCar(page)

  await driveTo(page, -501.9)
  await expect(metrics).toHaveAttribute('data-route', '3')
  await approachDoor(page, 20, -507.7)
  await expect(page.getByRole('button', { name: 'Entrar no local: Cabana da Trilha' })).toBeEnabled()
  await page.keyboard.press('KeyX')
  await expect(metrics).toHaveAttribute('data-room', 'cabana')
  await walkTo(page, 'x', -1.5)
  const light = page.locator('#room-light')
  await expect(light).toBeVisible()
  await light.click()
  await expect(light).toHaveText('Acender luz')
  await light.click()
  await expect(light).toHaveText('Apagar luz')
  const drawer = page.locator('#drawer-action')
  await expect(drawer).toBeHidden()
  await walkTo(page, 'x', -2.8)
  await walkTo(page, 'z', 1.15)
  await expect(drawer).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  const examine = page.locator('#photo-action')
  await expect(examine).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  const photo = page.getByRole('dialog', { name: 'Fotografia da cabana' })
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await photo.getByRole('button', { name: 'Ver verso' }).click()
  await expect(photo.getByText(/segunda via do recibo/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#viewport canvas')).toBeFocused()
  await drawer.click()
  await expect(examine).toBeHidden()
  await walkTo(page, 'x', .75)
  await expect(drawer).toBeHidden()
  await expect(page.locator('#investigate-action')).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  await expect(metrics).toHaveAttribute('data-clues', '1')
  await walkTo(page, 'x', 2.4)
  await walkTo(page, 'z', -3.3)
  await expect(page.getByRole('button', { name: 'Sair do interior' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  expect(await value(page, 'z')).toBeLessThan(-520)
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption('sam')
  await expect(metrics).toHaveAttribute('data-seat', 'front')
  expect(interiorRequests).toEqual(['motel', 'motel', 'posto', 'cabana'])
  await expect(metrics).toHaveAttribute('data-visual-gaps', '0')
  expect(uncaught).toEqual([])
})
