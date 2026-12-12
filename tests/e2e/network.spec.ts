import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { walkTo } from '../fixtures/walk'

test('conversa com Mara, recruta, recebe a patrulha e preserva o patrocínio após recarregar', async ({ page }) => {
  test.setTimeout(65_000)
  const state = applyCampaign(newCampaign(1050), { type: 'fixed-settle', species: 'fantasma' })
  await seedCampaign(page, state)
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#viewport canvas').focus()
  // Cross before the first southbound sedan, then use the west shoulder.
  await walkTo(page, 'x', -7.5, true)
  await walkTo(page, 'z', -8, true)
  await expect(page.getByRole('button', { name: 'Conversar com Mara Voss' })).toBeEnabled()
  await page.keyboard.press('KeyV')
  const network = page.getByRole('dialog', { name: 'Rede de caçadores' })
  await expect(network.getByRole('heading', { name: 'Mara Voss' })).toBeVisible()
  await network.getByRole('button', { name: 'Proteger a fonte' }).click()
  await network.getByRole('button', { name: 'Recrutar Mara Voss' }).click()
  await network.getByRole('button', { name: 'Enviar para patrulha da rodovia' }).click()
  const pending = network.getByRole('button', { name: 'Receber relatório da operação' })
  await expect(pending).toBeDisabled()
  const time = await network.getByText(/Retorno às/).textContent()
  const [, hours, minutes] = time!.match(/Retorno às (\d+):(\d+)/)!
  await network.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('button', { name: 'Conversar com Mara Voss' })).toBeHidden()
  await page.waitForFunction(until => {
    const time = document.querySelector<HTMLElement>('#metrics')!.dataset.worldTime
    if (!time) return false
    const [hours, minutes] = time.split(':').map(Number)
    return hours! * 60 + minutes! >= until
  }, Number(hours) * 60 + Number(minutes), { timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Conversar com Mara Voss' })).toBeVisible()
  await page.keyboard.press('KeyV')
  await pending.click()
  await expect(network).toContainText('Mara Voss trouxe 2 × Ração de viagem.')
  await network.getByRole('button', { name: /Aceitar com apoio/ }).click()
  await expect(network).toContainText('Patrocínio atual')
  await page.reload()
  await page.getByRole('button', { name: 'Rede de caçadores', exact: true }).click()
  await expect(network).toContainText('Patrocínio atual')
  await expect(network).toContainText('Mara Voss trouxe 2 × Ração de viagem.')
  const result = await page.evaluate(() => new Promise<{ ration: number; wallet: number }>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('campanha')
      const loaded = tx.objectStore('campanha').get('principal')
      loaded.onsuccess = () => resolve({ ration: loaded.result.payload.economy.bag.ration, wallet: loaded.result.payload.wallet })
      tx.oncomplete = () => db.close()
      tx.onabort = () => reject(tx.error)
    }
  }))
  expect(result).toEqual({ ration: 2, wallet: 82_800 })
})
