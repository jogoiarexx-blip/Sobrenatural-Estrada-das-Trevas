import { expect, test } from '@playwright/test'
import { generateContract } from '../../src/missions/director'
import { parkAtPlaza } from '../fixtures/hunt-route'
import { walkTo } from '../fixtures/walk'

test('aceita contrato, investiga um evento alternativo e recupera o pagamento único', async ({ page }) => {
  test.setTimeout(100_000)
  const seed = Array.from({ length: 100 }, (_, index) => index).find(index => generateContract(index, 1).anchor === 'demonio')!
  const expected = generateContract(seed, 1)
  await page.addInitScript(value => {
    const original = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = array => {
      if (array instanceof Uint32Array && array.length === 1) {
        array[0] = value
        return array
      }
      return original(array)
    }
  }, seed)
  await page.goto('./?jogar=1')
  const journal = page.getByRole('dialog', { name: 'Diário de Blackwood' })
  async function board() {
    await page.getByRole('button', { name: 'Diário e bestiário' }).click()
    await journal.getByRole('button', { name: 'Contratos', exact: true }).click()
  }
  await board()
  await expect(page.locator('#campaign-contract')).toContainText(expected.site.title)
  await expect(page.locator('#campaign-wallet')).toContainText('$500,00')
  await journal.getByRole('button', { name: 'Aceitar contrato' }).click()
  await expect(page.locator('#campaign-progress')).toContainText('Aceito')
  await page.reload()
  await board()
  await expect(page.locator('#campaign-progress')).toContainText('Aceito')
  await journal.getByRole('button', { name: 'Fechar' }).click()

  await parkAtPlaza(page)
  const metrics = page.locator('#metrics')
  const shortcut = expected.site.signs![2]!.at
  await walkTo(page, 'z', shortcut.z)
  await walkTo(page, 'x', shortcut.x)
  await expect(page.locator('#hunt-title')).toHaveText(expected.event.title)
  await page.getByRole('button', { name: expected.event.action }).click()
  await expect(metrics).toHaveAttribute('data-hunt-evidence', '4')

  const primary = expected.site.signs![0].at
  await walkTo(page, 'z', primary.z)
  await walkTo(page, 'x', primary.x)
  await page.getByRole('button', { name: 'Registrar vestígio' }).click()
  await expect(metrics).toHaveAttribute('data-hunt-evidence', '5')
  await walkTo(page, 'x', expected.site.start.x)
  await walkTo(page, 'z', expected.site.start.z)
  await page.getByRole('button', { name: 'Iniciar caçada' }).click()
  await expect(metrics).toHaveAttribute('data-hunt', 'demonio')
  await walkTo(page, 'x', expected.site.device.x)
  await walkTo(page, 'z', expected.site.device.z)
  await page.getByRole('button', { name: 'Ativar selo' }).click()
  await page.getByRole('button', { name: 'Iniciar banimento' }).click()
  const balance = String(50000 + expected.payout)
  await expect(metrics).toHaveAttribute('data-wallet', balance)
  await expect(page.locator('#hunt-hud')).toContainText('Recompensa registrada')
  await expect(metrics).toHaveAttribute('data-level', '3')
  await expect(metrics).toHaveAttribute('data-xp', '264')
  await page.getByRole('button', { name: 'Evolução', exact: true }).click()
  const progression = page.getByRole('dialog', { name: 'Evolução da equipe' })
  await progression.getByRole('button', { name: 'Desbloquear Recarga ágil' }).click()
  await expect(progression.getByRole('listitem').filter({ hasText: 'Recarga ágil' })).toContainText('Ativo')
  await progression.getByText('Domínio por espécie', { exact: true }).click()
  await expect(progression.getByRole('listitem').filter({ hasText: 'Demônio' })).toContainText('10/100')
  await progression.getByLabel('Ficha de').selectOption('bob')
  await expect(progression.locator('#progression-summary')).toContainText('Nível 1 · 0/100 XP')
  await progression.getByRole('button', { name: 'Fechar' }).click()

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('campanha', 'readwrite')
      tx.objectStore('campanha').put({ schemaVersion: 99 }, 'principal')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }))
  await page.reload()
  await board()
  await expect(metrics).toHaveAttribute('data-wallet', balance)
  await expect(page.locator('#campaign-save')).toContainText('recuperada')
  await expect(page.locator('#campaign-progress')).toContainText('Concluído')
  await journal.getByRole('button', { name: 'Buscar próximo contrato' }).click()
  await expect(page.locator('#campaign-contract')).toContainText('Contrato 2')
  await expect(metrics).toHaveAttribute('data-wallet', balance)
  await journal.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: 'Evolução', exact: true }).click()
  await expect(progression.getByRole('listitem').filter({ hasText: 'Recarga ágil' })).toContainText('Ativo')
})
