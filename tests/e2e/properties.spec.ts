import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { walkTo } from '../fixtures/walk'

test('libera o bunker, armazena e amplia o depósito, e recupera a reserva da propriedade', async ({ page }) => {
  test.setTimeout(60_000)
  const start = applyCampaign(newCampaign(1050), { type: 'fixed-settle', species: 'fantasma' })
  const ready = applyCampaign(start, { type: 'market', action: { kind: 'buy', good: 'medkit' } })
  await seedCampaign(page, ready)
  const bunkerRequests: string[] = []
  page.on('request', request => { if (request.url().endsWith('/bunker-interior.json')) bunkerRequests.push(request.url()) })
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready', 'true')
  await page.locator('#viewport canvas').focus()
  await walkTo(page, 'z', -40.7, true)
  await walkTo(page, 'x', -20, true)
  await page.keyboard.press('KeyG')
  const dialog = page.getByRole('dialog', { name: 'Propriedades da equipe' })
  await expect(dialog).toBeVisible()
  expect(bunkerRequests).toEqual([])
  await expect(dialog.getByRole('button', { name: 'Comprar propriedade' })).toBeDisabled()
  await dialog.getByRole('button', { name: 'Desbloquear pelo primeiro caso' }).click()
  await expect(dialog.locator('#property-status')).toContainText('Alteração registrada')
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.press('KeyG')
  await expect(page.locator('#metrics')).toHaveAttribute('data-room', 'bunker')
  expect(bunkerRequests).toHaveLength(1)
  await page.keyboard.press('KeyU')
  await dialog.getByRole('button', { name: 'Guardar Kit médico' }).click()
  await expect(dialog).toContainText('Equipe 0 · Depósito 1')
  await dialog.getByRole('button', { name: /Ampliar depósito/ }).click()
  await expect(dialog.locator('#property-summary')).toContainText('1/26')
  await expect(dialog.locator('#property-summary')).toContainText('$305,00')
  await dialog.getByRole('button', { name: 'Retirar Kit médico' }).click()
  await expect(dialog).toContainText('Equipe 1 · Depósito 0')
  await dialog.getByRole('button', { name: 'Guardar Kit médico' }).click()
  await expect(dialog).toContainText('Equipe 0 · Depósito 1')
  await dialog.getByRole('button', { name: 'Salvar cópia de segurança' }).click()
  await expect(dialog.locator('#property-status')).toContainText('Cópia de segurança gravada')
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('campanha', 'readwrite')
      const store = tx.objectStore('campanha')
      store.put({ corrupt: true }, 'principal')
      store.put({ corrupt: true }, 'anterior')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => reject(tx.error)
    }
  }))
  await page.reload()
  await expect(page.locator('#campaign-save')).toHaveText('Campanha recuperada da cópia anterior.')
  const restored = await page.evaluate(() => new Promise<{ owned: number; wallet: number; depot: boolean }>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('campanha')
      const data = tx.objectStore('campanha').get('principal')
      data.onsuccess = () => resolve({
        owned: data.result.estate.bunker.stock.medkit,
        wallet: data.result.payload.wallet,
        depot: data.result.estate.bunker.improvements.includes('depot'),
      })
      tx.oncomplete = () => db.close()
      tx.onabort = () => reject(tx.error)
    }
  }))
  expect(restored).toEqual({ owned: 1, wallet: 30_500, depot: true })
})

test('instala a bancada e a enfermaria do bunker e usa ambas com a equipe presente', async ({ page }) => {
  test.setTimeout(55_000)
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'demonio', sign })
  state = applyCampaign(state, { type: 'fixed-settle', species: 'demonio' })
  state = applyCampaign(state, { type: 'property', action: { kind: 'unlock', site: 'bunker' } })
  await seedCampaign(page, { ...state, progression: { ...state.progression, salvage: 1 } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Trio', exact: true }).click()
  await expect(metrics).toHaveAttribute('data-crew', 'trio')
  await page.locator('#team-menu summary').click()
  await page.getByLabel('Ordem para').selectOption('sam')
  await page.getByRole('button', { name: 'Treino de resgate' }).click()
  await expect(metrics).toHaveAttribute('data-sam-hp', '35', { timeout: 11_000 })
  await page.locator('#viewport canvas').focus()
  await walkTo(page, 'z', -40.7, true)
  await walkTo(page, 'x', -20, true)
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'bunker')
  await expect(metrics).toHaveAttribute('data-sam-area', 'bunker', { timeout: 8000 })
  await page.keyboard.press('KeyU')
  const base = page.getByRole('dialog', { name: 'Propriedades da equipe' })
  await base.getByRole('button', { name: /Montar bancada/ }).click()
  await expect(base).toContainText('Bancada disponível')
  await base.getByRole('button', { name: /Montar enfermaria/ }).click()
  await base.getByRole('button', { name: 'Tratar equipe presente' }).click()
  await expect(metrics).toHaveAttribute('data-sam-hp', '75')
  await base.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.press('KeyP')
  const evolution = page.getByRole('dialog', { name: 'Evolução da equipe' })
  await evolution.getByText('Bancada e melhorias', { exact: true }).click()
  await evolution.getByRole('button', { name: 'Fabricar kit médico' }).click()
  await expect(evolution.locator('#progression-resources')).toContainText('$325,00')
  await evolution.getByRole('button', { name: 'Fechar' }).click()
  await page.keyboard.press('KeyU')
  await expect(base).toContainText('Kit médico · Equipe 1 · Depósito 0')
})
