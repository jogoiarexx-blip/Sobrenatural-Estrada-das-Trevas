import { expect, test } from '@playwright/test'
import { walkTo } from '../fixtures/walk'

test('trânsito freia para Sam e segue quando ele libera a faixa', async ({page}) => {
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true')
  await page.locator('canvas').focus()
  await page.evaluate(() => {
    const hunter = document.querySelector<HTMLSelectElement>('#hunter')!
    hunter.value = 'sam'
    hunter.dispatchEvent(new Event('change'))
    const target = document.querySelector<HTMLSelectElement>('#team-target')!
    target.value = 'all'
    document.querySelector<HTMLButtonElement>('[data-order="hold"]')!.click()
  })
  const team = page.getByLabel('Estado da equipe')
  await expect(team).toContainText('Jim · 100 PV · Aguardar')
  await expect(team).toContainText('Bob · 100 PV · Aguardar')
  await expect(metrics).toHaveAttribute('data-braking','1',{timeout:12000})
  await walkTo(page,'x',-8)
  await expect(metrics).toHaveAttribute('data-braking','0',{timeout:8000})
})
