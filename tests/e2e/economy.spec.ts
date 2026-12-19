import { expect, test } from '@playwright/test'
import { encodeCampaign, newCampaign } from '../../src/missions/campaign'
import { fuelCapacity, roadsideFuel } from '../../src/economy/market'
import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'

test('abastece e repara no Posto Pinheiro, negocia suprimentos e recarrega o saldo', async ({ page }) => {
  test.setTimeout(100_000)
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await expect(page.locator('#drive-metres')).toHaveText('2250 m')
  await expect(page.locator('#drive-health')).toHaveText('Condição 100%')
  await expect(page.locator('#gear')).toHaveText('P')
  await page.keyboard.down('KeyW')
  try {
    await expect(page.locator('#gear')).toHaveText('D')
    await expect(page.locator('#vehicle-speed')).toHaveText('54 km/h', { timeout: 12_000 })
    await expect.poll(() => page.locator('#speed-needle').evaluate(node =>
      Number.parseFloat(node.style.transform.slice(7)))).toBeCloseTo(-2.8, 1)
    await page.waitForFunction(() =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -225.3, undefined, { timeout: 35_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6500 }).toBeLessThanOrEqual(0.35)
  await expect(metrics).toHaveAttribute('data-car-speed', '0.00')
  const { carZ, fuel } = await metrics.evaluate(el => ({ ...el.dataset }))
  // The route is straight and carZ is rounded to a centimetre.
  expect(Math.abs(fuelCapacity - Number(fuel) - (8 - Number(carZ)) * 800)).toBeLessThan(6)
  await expect(page.locator('#drive-metres')).toHaveText(Math.floor(Number(fuel) / 800) + ' m')
  const dialog = page.getByRole('dialog', { name: 'Serviços de Blackwood' })
  await expect(page.locator('#local-service')).toHaveAttribute('data-primary', 'E')
  await page.keyboard.press('KeyE')
  await expect(dialog.getByRole('heading', { name: 'Abastecimento e Oficina Pinheiro' })).toBeVisible()
  await dialog.getByRole('button', { name: /Encher tanque/ }).click()
  await expect(dialog.locator('#services-wallet')).toContainText('$455,00')
  await expect(metrics).toHaveAttribute('data-fuel', String(fuelCapacity))
  await dialog.getByRole('button', { name: /Reparar carro/ }).click()
  await expect(dialog.locator('#services-wallet')).toContainText('$390,00')
  await dialog.getByRole('button', { name: 'Fechar' }).click()

  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walkTo(page, 'z', -253.6)
  await walkTo(page, 'x', -23, true)
  await expect(page.getByRole('button', { name: 'Entrar no local: Posto Pinheiro' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'posto')
  await page.getByRole('button', { name: 'Serviços', exact: true }).click()
  const ration = dialog.getByRole('listitem').filter({ hasText: 'Ração de viagem' })
  await ration.getByRole('button', { name: 'Comprar Ração de viagem' }).click()
  await expect(ration).toContainText('Estoque 7 · Equipe 1')
  await expect(dialog.locator('#services-wallet')).toContainText('$375,00')
  await ration.getByRole('button', { name: 'Vender Ração de viagem' }).click()
  await expect(ration).toContainText('Estoque 8 · Equipe 0')
  await expect(dialog.locator('#services-wallet')).toContainText('$383,00')
  const parts = dialog.getByRole('button', { name: 'Comprar Peças de manutenção' })
  await parts.click()
  await expect(dialog.locator('#services-wallet')).toContainText('$348,00')
  await parts.click()
  await expect(dialog.locator('#services-wallet')).toContainText('$313,00')
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: 'Evolução', exact: true }).click()
  const progression = page.getByRole('dialog', { name: 'Evolução da equipe' })
  await progression.getByText('Bancada e melhorias', { exact: true }).click()
  await progression.getByRole('button', { name: 'Calibrar pistola' }).click()
  await expect(progression.locator('#progression-resources')).toContainText('$238,00')
  await progression.getByRole('button', { name: 'Melhorar a aderência' }).click()
  await expect(progression.locator('#progression-resources')).toContainText('$88,00')

  await page.reload()
  await page.getByRole('button', { name: 'Evolução', exact: true }).click()
  await progression.getByText('Bancada e melhorias', { exact: true }).click()
  await expect(progression.getByRole('listitem').filter({ hasText: 'Calibrar pistola' })).toContainText('Nível 1/2')
  await expect(progression.getByRole('listitem').filter({ hasText: 'Melhorar a aderência' })).toContainText('Nível 1/2')
  await expect(progression.locator('#progression-resources')).toContainText('$88,00')
  await expect(metrics).toHaveAttribute('data-fuel', String(fuelCapacity))
})

test('socorro gratuito permite voltar à estrada com carteira e tanque vazios', async ({ page }) => {
  const initial = newCampaign(400)
  const data = encodeCampaign({ ...initial, wallet: 0, economy: { ...initial.economy, spent: 50000, fuel: 0 } })
  await page.goto('./third-party-notices.txt')
  await page.evaluate(envelope => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('campanha')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('campanha', 'readwrite')
      tx.objectStore('campanha').put(envelope, 'principal')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), data)

  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await expect(metrics).toHaveAttribute('data-fuel', '0')
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await expect(page.locator('#vehicle-condition')).toContainText('Peça socorro')
    await expect(page.locator('#drive-warning')).toContainText('Sem gasolina')
    await expect(page.locator('#drive-warning')).toBeVisible()
    await expect(metrics).toHaveAttribute('data-car-speed', '0.00')
  } finally {
    await page.keyboard.up('KeyW')
  }
  await page.keyboard.press('KeyL')
  const dialog = page.getByRole('dialog', { name: 'Serviços de Blackwood' })
  await dialog.getByRole('button', { name: 'Solicitar combustível de emergência' }).click()
  await expect(metrics).toHaveAttribute('data-fuel', String(roadsideFuel))
  await expect(page.locator('#drive-metres')).toHaveText('375 m')
  await expect(page.locator('#drive-warning')).toContainText('Reserva')
  await expect(dialog.locator('#services-wallet')).toContainText('$0,00')
  await expect(dialog.getByRole('button', { name: 'Solicitar combustível de emergência' })).toBeHidden()
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async () => Number(await metrics.getAttribute('data-car-z')), { timeout: 12_000 }).toBeLessThan(6)
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Number(await metrics.getAttribute('data-fuel'))).toBeLessThan(roadsideFuel)
})
