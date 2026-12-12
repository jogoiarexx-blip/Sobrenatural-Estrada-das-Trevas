import { expect, test } from '@playwright/test'
import { reachPlazaHunt } from '../fixtures/hunt-route'
import { walkTo } from '../fixtures/walk'

test('investiga o selo, interrompe o banimento ao sair do círculo e salva o hospedeiro', async ({ page }) => {
  test.setTimeout(85_000)
  await page.goto('./?jogar=1')
  await page.getByRole('button', { name: 'Diário e bestiário' }).click()
  const dialog = page.getByRole('dialog', { name: 'Diário de Blackwood' })
  await dialog.getByRole('button', { name: 'Caçadas', exact: true }).click()
  await expect(dialog.getByRole('listitem')).toHaveCount(5)
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await reachPlazaHunt(page)
  await walkTo(page, 'x', 20)
  await page.getByRole('button', { name: 'Ativar selo' }).click()
  await page.getByRole('button', { name: 'Iniciar banimento' }).click()
  await expect(page.locator('#hunt-status')).toContainText('Banimento')
  await walkTo(page, 'z', -267, true)
  await expect(page.locator('#hunt-detail')).toContainText('Banimento interrompido')
  await walkTo(page, 'z', -271, true)
  await page.getByRole('button', { name: 'Iniciar banimento' }).click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-hunt-done', 'demonio')
  await expect(page.locator('#hunt-hud')).toContainText('Hospedeiro resgatado')
})
