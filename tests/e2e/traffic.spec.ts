import { expect, test } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { walkTo } from '../fixtures/walk'

test('trânsito freia para Sam e segue quando ele libera a faixa', async ({page}) => {
  await seedCampaign(page,newCampaign(1050))
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true')
  // Jim starts following Sam as soon as control changes. Stage both east of
  // the lane so the hold order cannot freeze Jim in front of the traffic.
  await page.locator('canvas').focus()
  await walkTo(page,'x',3)
  await page.getByRole('combobox',{name:'Caçador',exact:true}).selectOption('sam')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button',{name:'Aguardar',exact:true}).click()
  await expect(page.getByLabel('Estado da equipe')).toContainText('Jim · 100 PV · Aguardar')
  await page.locator('canvas').focus()
  // Sam may have followed Jim before the switch. Place him in the actual lane.
  await walkTo(page,'x',-2.45)
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-x')) + 2.45)).toBeLessThan(.8)
  await expect(metrics).toHaveAttribute('data-braking','1',{timeout:12000})
  await walkTo(page,'x',-5.9)
  await expect.poll(async () => Number(await metrics.getAttribute('data-x'))).toBeLessThan(-5.3)
  await expect(metrics).toHaveAttribute('data-braking','0')
  await expect(metrics).toHaveAttribute('data-traffic','1')
})
