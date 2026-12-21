import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'

test('WebGL2 indisponível mostra recuperação e permite voltar ao menu', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      if (args[0] === 'webgl2') return null
      return original.apply(this, args)
    } as typeof original
  })
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toContainText('WebGL2 indisponível')
  await page.getByRole('button', { name: 'Voltar ao menu', exact: true }).click()
  await expect(page.locator('#launcher')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nova campanha', exact: true })).toBeEnabled()
})

test('uma carga interrompida permite tentar novamente na mesma campanha', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await seedCampaign(page, applyCampaign(newCampaign(1050), { type: 'fixed-settle', species: 'fantasma' }))
  await page.route('**/ground-grain.webp', route => route.abort())
  await page.goto('./?jogar=1')
  await expect(page.getByRole('status')).toContainText('Não foi possível abrir a textura')
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeFocused()
  await expect(page.locator('#viewport canvas')).toHaveCount(0)
  await page.unroute('**/ground-grain.webp')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.', { timeout: 20_000 })
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready', 'true')
  await expect(page.locator('#metrics')).toHaveAttribute('data-wallet', '85000')
  await expect(page.locator('#viewport canvas')).toHaveCount(1)
  await expect(page.locator('#viewport canvas')).toBeFocused()
  expect(errors).toEqual([])
})

test('falha ao entrar pelo menu libera o retorno e uma nova tentativa', async ({ page }) => {
  await page.route('**/ground-grain.webp', route => route.abort())
  await page.goto('./')
  await page.getByRole('button', { name: 'Nova campanha', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Voltar ao menu', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Voltar ao menu', exact: true }).click()
  await expect(page.locator('#launcher')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nova campanha', exact: true })).toBeEnabled()
  await page.unroute('**/ground-grain.webp')
  await page.getByRole('button', { name: 'Nova campanha', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.', { timeout: 20_000 })
  await expect(page.locator('#viewport canvas')).toHaveCount(1)
})
