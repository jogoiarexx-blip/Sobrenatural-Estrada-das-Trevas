import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'
import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'

test('temporada abre com N, marca o motel e permite retornar à cena', async ({ page }) => {
  await page.goto('./?jogar=1')
  await expect(page.locator('#season-open')).toBeEnabled()
  await page.locator('canvas').focus()
  await page.keyboard.press('KeyN')
  const dialog = page.getByRole('dialog', { name: 'O despertar' })
  await expect(dialog).toContainText('Ruído na Estrada')
  await expect(dialog.getByText('Recolher pista')).toHaveCount(0)
  await dialog.getByText('Marcar no GPS').click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('canvas')).toBeFocused()
})

test('decisão no motel persiste no navegador', async ({ page }) => {
  let state = newCampaign(1050)
  for (const sign of [0,1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo','fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  await seedCampaign(page, { ...state, season: { step: 2, clues: 0 } })
  await page.goto('./?jogar=1')
  await page.locator('#season-open').click()
  await expect(page.getByText(/Ocultar o nome/)).toHaveCount(0)
  await page.getByRole('button',{name:'Assumir Bob solo'}).click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-crew','bob')
  await page.locator('#season-open').click()
  await page.getByText(/Ocultar o nome/).click()
  await expect(page.locator('#season-content')).toContainText('Fazenda Holloway')
  await page.reload()
  await page.locator('#season-open').click()
  await expect(page.locator('#season-content')).toContainText('Fazenda Holloway')
})

test('viagem ao motel libera o segundo caso e grava o avanço', async ({ page }) => {
  test.setTimeout(65000)
  await seedCampaign(page, newCampaign(1050))
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -91)
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 7500 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walkTo(page, 'z', -121, true)
  await walkTo(page, 'x', 19, true)
  await page.keyboard.press('KeyN')
  await page.locator('#season-dialog').getByText('Recolher pista').click()
  await expect(page.locator('#season-content')).toContainText('Vozes de Blackwood')
  await page.reload()
  await expect(page.locator('#season-open')).toContainText('2/7')
})
