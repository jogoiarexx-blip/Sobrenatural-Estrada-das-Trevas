import { approachMotel } from '../fixtures/walk'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'

async function order(page: Page, command: string, target = 'all') {
  await page.locator('#team-menu summary').click()
  await page.getByLabel('Ordem para').selectOption(target)
  await page.getByRole('button', { name: command, exact: true }).click()
}

async function walk(page: Page, field: 'x' | 'z', target: number) {
  const start = Number(await page.locator('#metrics').getAttribute(`data-${field}`))
  if (Math.abs(start - target) < 0.55) return
  const direction = Math.sign(target - start)
  const key = field === 'x' ? direction > 0 ? 'KeyD' : 'KeyA' : direction > 0 ? 'KeyS' : 'KeyW'
  await page.keyboard.down('Shift')
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(({ field, target, direction }) =>
      direction * (Number(document.querySelector<HTMLElement>('#metrics')?.dataset[field]) - target) > -0.3,
    { field, target, direction }, { timeout: 12_000 })
  } finally {
    await page.keyboard.up(key)
    await page.keyboard.up('Shift')
  }
}

test('ordens coletivas e individuais mudam o acompanhamento', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  await order(page, 'Aguardar')
  const metrics = page.locator('#metrics')
  await expect(page.getByLabel('Estado da equipe')).toContainText('Sam · 100 PV · Aguardar')
  const startSam = await metrics.getAttribute('data-sam-z')
  const startBob = await metrics.getAttribute('data-bob-z')
  await walk(page, 'z', -9)
  await expect(metrics).toHaveAttribute('data-sam-z', startSam!)
  await expect(metrics).toHaveAttribute('data-bob-z', startBob!)
  await order(page, 'Reagrupar', 'sam')
  await expect.poll(async () => Number(await metrics.getAttribute('data-sam-z')), { timeout: 9000 }).toBeLessThan(-4)
  await expect(metrics).toHaveAttribute('data-bob-z', startBob!)
  await order(page, 'Seguir', 'bob')
  await expect.poll(async () => Number(await metrics.getAttribute('data-bob-z')), { timeout: 9000 }).toBeLessThan(-4)
})

test('embarque e desembarque automáticos mantêm assentos exclusivos e levam a equipe ao interior', async ({ page }) => {
  test.setTimeout(54_000)
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  await boardHunter(page, 'jim', 'driver')
  const panel = page.locator('#vehicle-occupancy')
  await expect(panel).toContainText('Dianteiro · Sam', { timeout: 11_000 })
  await expect(panel).toContainText('Traseiro esquerdo · Bob')
  const metrics = page.locator('#metrics')
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => Number(await metrics.getAttribute('data-car-speed'))).toBeGreaterThan(1)
    await page.keyboard.press('Digit2')
    await expect(metrics).toHaveAttribute('data-hunter', 'jim')
    await page.waitForFunction(() =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -98.5, undefined, { timeout: 25_000 })
  } finally { await page.keyboard.up('KeyW') }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed')))).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await expect(page.getByLabel('Estado da equipe')).not.toContainText('No carro')
  await approachMotel(page)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  await expect(metrics).toHaveAttribute('data-sam-area', 'motel', { timeout: 9000 })
  await expect(metrics).toHaveAttribute('data-bob-area', 'motel', { timeout: 9000 })
  await page.keyboard.press('Digit2')
  await expect(metrics).toHaveAttribute('data-hunter', 'sam')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  await page.keyboard.press('Digit1')
  await expect(metrics).toHaveAttribute('data-hunter', 'jim')
  await walk(page, 'x', -3.12)
  await walk(page, 'z', 3.3)
  await expect(page.getByRole('button', { name: 'Sair do interior' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await expect(metrics).toHaveAttribute('data-sam-area', 'outdoor', { timeout: 10_000 })
  await expect(metrics).toHaveAttribute('data-bob-area', 'outdoor', { timeout: 10_000 })
})

test('socorro manual e alternância conservam os 35 PV na mesma posição', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await order(page, 'Aguardar')
  await page.locator('#team-menu summary').click()
  await page.getByLabel('Ordem para').selectOption('sam')
  await page.getByRole('button', { name: 'Treino de resgate' }).click()
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-sam-hp', '0')
  await page.keyboard.press('Digit2')
  await expect(metrics).toHaveAttribute('data-hunter', 'jim')
  const samX = Number(await metrics.getAttribute('data-sam-x'))
  const samZ = Number(await metrics.getAttribute('data-sam-z'))
  await walk(page, 'x', samX)
  await walk(page, 'z', samZ)
  await expect(page.getByRole('button', { name: 'Socorrer', exact: true })).toBeVisible()
  await page.keyboard.press('KeyR')
  await expect(metrics).toHaveAttribute('data-sam-hp', '35')
  const x = await metrics.getAttribute('data-sam-x')
  await page.keyboard.press('Digit2')
  await expect(metrics).toHaveAttribute('data-hunter', 'sam')
  await expect(metrics).toHaveAttribute('data-x', x!)
  await page.keyboard.press('Digit1')
  await page.keyboard.press('Digit2')
  await expect(metrics).toHaveAttribute('data-hunter', 'sam')
  await expect(metrics).toHaveAttribute('data-sam-hp', '35')
})

test('um companheiro disponível socorre o incapacitado autonomamente', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  await page.locator('#team-menu summary').click()
  await page.getByLabel('Ordem para').selectOption('sam')
  await page.getByRole('button', { name: 'Treino de resgate' }).click()
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-sam-hp', '0')
  await expect(metrics).toHaveAttribute('data-sam-hp', '35', { timeout: 11_000 })
  await expect(metrics).toHaveAttribute('data-hunter', 'jim')
})

test('a ordem Embarcar ocupa o assento de passageiro mesmo com o motorista a pé', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.')
  await order(page, 'Embarcar', 'sam')
  await expect(page.getByLabel('Estado da equipe')).toContainText('Sam · 100 PV · No carro', { timeout: 10_000 })
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat', 'foot')
  await boardHunter(page, 'jim', 'driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Motorista · Jim | Dianteiro · Sam')
})
