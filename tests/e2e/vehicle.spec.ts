import { expect, test } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'

test('mantém três assentos, permite assumir a direção e desembarca sem perder passageiros', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeDisabled()
  await boardHunter(page, 'jim', 'driver')
  await boardHunter(page, 'sam', 'front')
  await boardHunter(page, 'bob', 'rearLeft')
  await expect(page.locator('#vehicle-occupancy')).toHaveText(
    'Motorista · Jim | Dianteiro · Sam | Traseiro esquerdo · Bob',
  )
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(300)
  await page.keyboard.up('KeyW')
  await expect(page.locator('#metrics')).toHaveAttribute('data-car-z', '8.00')
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption('jim')
  await page.getByRole('button', { name: 'Sair do carro' }).click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'foot')
  await expect(page.locator('#vehicle-status')).toHaveText('Jim saiu do carro.')
  await page.getByRole('combobox', { name: 'Caçador', exact: true }).selectOption('sam')
  await page.getByRole('button', { name: 'Assumir direção' }).click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'driver')
  await expect(page.locator('#vehicle-occupancy')).toHaveText('Motorista · Sam | Traseiro esquerdo · Bob')
})

test('dirige, atualiza o GPS, exige parada para sair e volta à câmera a pé', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  await boardHunter(page, 'jim', 'driver')
  const metrics = page.locator('#metrics')
  const route = page.locator('#route-text')
  await expect(route).toContainText('Desvio da barreira')
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => Number(await metrics.getAttribute('data-car-speed'))).toBeGreaterThan(2)
    await page.keyboard.press('KeyF')
    await expect(page.locator('#vehicle-status')).toHaveText('Pare o carro para entrar ou sair.')
    await expect(route).toContainText('Fim do percurso', { timeout: 10_000 })
    await expect(route).toHaveText('Percurso concluído', { timeout: 12_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed')))).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await expect(page.locator('#drive-hud')).toBeHidden()
  expect(Number(await metrics.getAttribute('data-z'))).toBeLessThan(-60)
})

test('o painel indica a ré e volta ao zero ao estacionar', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  await boardHunter(page, 'jim', 'driver')
  await expect(page.locator('#speed-ticks text')).toHaveCount(13)
  await page.keyboard.down('KeyS')
  try {
    await expect(page.locator('#gear')).toHaveText('R')
    await expect(page.locator('#vehicle-speed')).toHaveText(/^[1-9]\d* km\/h$/)
  } finally {
    await page.keyboard.up('KeyS')
  }
  await expect(page.locator('#vehicle-speed')).toHaveText('0 km/h')
  await expect(page.locator('#gear')).toHaveText('P')
})

test('esterça o carro e usa a câmera veicular com o controle da câmera', async ({ page }) => {
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  await boardHunter(page, 'jim', 'driver')
  const metrics = page.locator('#metrics')
  await page.keyboard.down('KeyW')
  await page.keyboard.down('KeyA')
  try {
    await expect.poll(async () => Number(await metrics.getAttribute('data-car-yaw'))).toBeGreaterThan(0.3)
  } finally {
    await page.keyboard.up('KeyA')
    await page.keyboard.up('KeyW')
  }
  await page.keyboard.down('KeyQ')
  try {
    await expect.poll(async () => {
      const state = await metrics.evaluate(element => ({ ...element.dataset }))
      return Number(state.yaw) - Number(state.carYaw)
    }).toBeGreaterThan(0.3)
  } finally {
    await page.keyboard.up('KeyQ')
  }
})

test('o botão inferior do gamepad embarca e o analógico aplica aceleração', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [{ pressed: false }] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  await page.goto('./?modo=treino')
  await expect(page.getByRole('status')).toHaveText('Área de treino pronta.')
  await page.locator('canvas').focus()
  await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.axes, { 0: 1 }))
  await expect(page.getByRole('button', { name: 'Entrar no carro' })).toBeEnabled()
  await page.evaluate(() => {
    const pad = navigator.getGamepads()[0]!
    Object.assign(pad.axes, { 0: 0 })
    Object.assign(pad.buttons[0]!, { pressed: true })
  })
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-seat', 'driver')
  await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.axes, { 1: -1 }))
  await expect.poll(async () => Number(await metrics.getAttribute('data-car-z'))).toBeLessThan(7.0)
  await expect(metrics).toHaveAttribute('data-seat', 'driver')
})
