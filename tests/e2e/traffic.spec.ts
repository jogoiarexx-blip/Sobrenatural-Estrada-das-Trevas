import { expect, test } from '@playwright/test'
import { walkTo } from '../fixtures/walk'

test('trânsito freia para Sam e segue quando ele libera a faixa', async ({page}) => {
  await page.goto('./')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true')
  await page.getByRole('combobox',{name:'Caçador',exact:true}).selectOption('sam')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button',{name:'Aguardar',exact:true}).click()
  await page.locator('canvas').focus()
  await expect(metrics).toHaveAttribute('data-braking','1',{timeout:12000})
  await walkTo(page,'x',-5.9)
  await expect(metrics).toHaveAttribute('data-braking','0')
})
