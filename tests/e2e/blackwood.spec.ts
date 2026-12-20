import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { walkTo as walkIndoors } from '../fixtures/walk'
import { boardHunter } from '../fixtures/driver'
import { seedCampaign } from '../fixtures/campaign-save'
import { newCampaign } from '../../src/missions/campaign'
import { sampleInterior } from '../fixtures/interior-sample'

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
  // Long drives need simulation time for acceleration plus headroom for
  // software rendering on CI. Keep the original parking and braking checks.
  const metres = Math.abs(await value(page,'car-z') - parkingZ)
  const timeout = Math.max(38_000, 10_000 + Math.ceil(metres / 15 * 1600))
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(z =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < z, parkingZ + 20.5, { timeout })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(await value(page, 'car-speed')), { timeout: 5500 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'foot')
}

// Braking distance varies with frame time. Cross ahead of the parked car
// before lining up with the doorway, leaving the collision checks active.
async function approachSite(page: Page, x: number, z: number) {
  await walkTo(page, 'z', (await value(page, 'car-z')) - 4.8)
  await walkTo(page, 'x', Math.sign(x) * 9)
  await walkTo(page, 'z', z)
  await walkTo(page, 'x', x)
}

async function returnToCar(page: Page) {
  const carX = await value(page, 'car-x')
  const carZ = await value(page, 'car-z')
  // Approach from the same side as the exit. With a longer braking
  // distance, walking straight to the left door can cross the parked car.
  const side = (await value(page, 'x')) > carX ? 1 : -1
  await walkTo(page, 'x', carX + side * 3.45)
  await walkTo(page, 'z', carZ)
  await walkTo(page, 'x', carX + side * 1.95)
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  await page.keyboard.press('KeyF')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'driver')
}

test('percorre Blackwood com passageiro, recupera falha e visita os três interiores', async ({ page }) => {
  const measure = process.env.QA_INTERIOR_PERF === '1'
  test.setTimeout(measure ? 480_000 : 145_000)
  if (measure) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seedCampaign(page, newCampaign(1050))
  }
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
  await approachSite(page, 19, -124.7)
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
  const tap = page.locator('#tap-action')
  await expect(tap).toBeHidden()
  await walkTo(page, 'z', -2.55)
  await sampleInterior(page, 'motel')
  await expect(tap).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  await expect(tap).toHaveText('Fechar torneira')
  await expect(page.locator('#place-status')).toContainText('Quarto 12')
  await expect(metrics).toHaveAttribute('data-clues', '0')
  await walkTo(page, 'z', 3.2)
  await expect(tap).toBeHidden()
  await expect(page.locator('#place-status')).not.toContainText('Quarto 12')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await returnToCar(page)

  await driveTo(page, -247.9)
  await approachSite(page, -23, -253.7)
  await expect(page.getByRole('button', { name: 'Entrar no local: Posto Pinheiro' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'posto')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await returnToCar(page)

  await driveTo(page, -501.9)
  await expect(metrics).toHaveAttribute('data-route', '3')
  await approachSite(page, 20, -507.7)
  await expect(page.getByRole('button', { name: 'Entrar no local: Cabana da Trilha' })).toBeEnabled()
  await page.keyboard.press('KeyX')
  await expect(metrics).toHaveAttribute('data-room', 'cabana')
  await walkIndoors(page, 'x', -1.5)
  const light = page.locator('#room-light')
  await expect(light).toBeVisible()
  await light.click()
  await expect(light).toHaveText('Acender luz')
  await light.click()
  await expect(light).toHaveText('Apagar luz')
  const drawer = page.locator('#drawer-action')
  await expect(drawer).toBeHidden()
  // Line up in the open aisle first. Approaching from the door side
  // can leave a sprinting hunter pressed against the end of the dresser.
  await walkIndoors(page, 'z', 1.15)
  await walkIndoors(page, 'x', -2.8)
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
  await walkIndoors(page, 'x', .75)
  await expect(drawer).toBeHidden()
  await expect(page.locator('#investigate-action')).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  await expect(metrics).toHaveAttribute('data-clues', '1')
  await walkIndoors(page, 'x', -1.58)
  await walkIndoors(page, 'z', -2.55)
  await sampleInterior(page, 'cabana')
  await expect(tap).toHaveText('Abrir torneira')
  await expect(tap).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyX')
  await expect(page.locator('#place-status')).toContainText('cozinha')
  await tap.click()
  await expect(tap).toHaveText('Abrir torneira')
  await expect(page.locator('#viewport canvas')).toBeFocused()
  await expect(metrics).toHaveAttribute('data-clues', '1')
  await walkIndoors(page, 'x', 2.4)
  await walkIndoors(page, 'z', -3.3)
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

test('resgata a vítima com E na clareira e avança o objetivo da caçada', async ({ page }) => {
  test.setTimeout(105_000)
  await seedCampaign(page, { ...newCampaign(1050), fixedEvidence: { wendigo: 3 } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await driveTo(page, -492)
  await approachSite(page, 13, -498)
  await page.getByRole('button', { name: 'Iniciar caçada' }).click()
  await expect(metrics).toHaveAttribute('data-hunt', 'wendigo')
  await walkTo(page, 'x', 17.75)
  await walkTo(page, 'z', -502.65)
  const rescue = page.getByRole('button', { name: 'Resgatar vítima' })
  await expect(rescue).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  await expect(page.locator('#hunt-detail')).toContainText('Vítima a salvo')
  await expect(rescue).toBeHidden()
  await expect(page.locator('#hunt-status')).toContainText('luz')
})

test('segue as três pistas do hóspede, abastece por fração e chama a reserva', async ({ page }) => {
  test.setTimeout(210_000)
  await seedCampaign(page, newCampaign(1050))
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar', exact: true }).click()
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  await page.locator('#season-content section').filter({ hasText: 'O hóspede sem nome' }).getByRole('button').click()
  await boardHunter(page, 'jim', 'driver')

  async function enter(id: string, x: number, z: number) {
    await approachSite(page, x, z)
    await page.keyboard.press('KeyG')
    await expect(metrics).toHaveAttribute('data-room', id)
  }
  async function read(label: string, receipt: string) {
    await expect(page.locator('#case-action')).toHaveText(label)
    await expect(page.locator('#case-action')).toHaveAttribute('data-primary', 'E')
    await page.keyboard.press('KeyE')
    await expect(page.locator('#season-dialog[open] .case-receipt')).toContainText(receipt)
    await page.locator('#season-close').click()
    await expect(page.locator('#viewport canvas')).toBeFocused()
  }
  async function exit(x: number) {
    await walkTo(page, 'z', 2.76)
    await walkTo(page, 'x', x)
    await walkTo(page, 'z', 3.4)
    await page.keyboard.press('KeyG')
    await expect(metrics).toHaveAttribute('data-room', 'outdoor')
    await returnToCar(page)
  }

  await driveTo(page, -118.9)
  await enter('motel', 19, -124.7)
  await walkTo(page, 'x', 2.45)
  await walkTo(page, 'z', -1.46)
  await read('Pegar ficha do hóspede', 'vale do Posto Pinheiro')
  await expect(metrics).toHaveAttribute('data-gps', 'posto')
  await exit(-3.12)

  await driveTo(page, -247.9)
  await page.locator('#local-service').click()
  const partial = page.getByRole('button', { name: /Adicionar \+/ })
  await expect(partial).toBeEnabled()
  const cost = Math.ceil((1_800_000 - await value(page, 'fuel')) * 4500 / 1_800_000)
  await partial.click()
  await expect(metrics).toHaveAttribute('data-fuel', '1800000')
  await expect(metrics).toHaveAttribute('data-wallet', String(50000 - cost))
  await page.locator('#services-close').click()
  await enter('posto', -23, -253.7)
  // Cross the open aisle before approaching the counter. Sprinting up the
  // left side can carry the hunter behind the corner between two HUD samples.
  await walkIndoors(page, 'z', -.26)
  await walkIndoors(page, 'x', .12)
  await walkIndoors(page, 'z', -1.45)
  await expect(page.locator('#investigation-field')).toBeVisible()
  const clue = await page.locator('#investigation-field').boundingBox()
  const roster = await page.locator('#team-hud').boundingBox()
  expect(clue!.y + clue!.height).toBeLessThan(roster!.y)
  await read('Conferir segunda via', 'entrega de remédios')
  await expect(metrics).toHaveAttribute('data-gps', 'cabana')
  await walkIndoors(page, 'z', -.24)
  await walkIndoors(page, 'x', -2.86)
  await exit(-2.86)

  await driveTo(page, -501.9)
  await enter('cabana', 20, -507.7)
  await walkTo(page, 'x', 2.56)
  await walkTo(page, 'z', 1.55)
  await read('Abrir encomenda', 'Recebeu 1 × Kit médico')
  await exit(-2.6)
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  for (const name of ['Sam', 'Bob']) await expect(page.locator('#vehicle-occupancy')).toContainText(name, { timeout: 18_000 })
  await page.reload()
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  await expect(page.locator('#season-content section').filter({ hasText: 'O hóspede sem nome' })).toContainText('CONCLUÍDA')
})
