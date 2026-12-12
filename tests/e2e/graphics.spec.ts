import { expect, test } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { weatherAt } from '../../src/world/environment/cycle'
import { seedCampaign } from '../fixtures/campaign-save'
import { walkTo } from '../fixtures/walk'

test('neblina noturna, mudança de perfil, torre da rodovia e retomada', async ({ page }) => {
  test.setTimeout(55000)
  const seed = Array.from({ length: 100 }, (_, i) => i).find(i => weatherAt(i, 1280, 'woodland') === 'clear')!
  await seedCampaign(page, { ...newCampaign(seed), world: { minute: 1280, roadside: 0 } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-fog-far', '150')
  await page.locator('#quality').selectOption('high', { force: true })
  await expect(metrics).toHaveAttribute('data-fog-far', '220')
  await page.locator('#quality').selectOption('low', { force: true })
  await page.locator('canvas').focus()
  for (const z of [-32,-61,-87]) await walkTo(page, 'z', z, true)
  await walkTo(page, 'x', -3.8)
  await expect(page.locator('#road-event-action')).toBeEnabled()
  await page.keyboard.press('KeyH')
  await expect(metrics).toHaveAttribute('data-relay', '1')
  await page.reload()
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 20000 })
  await page.locator('#season-open').click()
  await page.getByText('Caso opcional • Frequência perdida (1/3)').click()
  await expect(page.locator('#season-content')).toContainText('Fazenda Holloway')
})
