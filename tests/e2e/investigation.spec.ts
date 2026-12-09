import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'

async function walkTo(page: Page, axis: 'x' | 'z', target: number, sprint = false) {
  const start = Number(await page.locator('#metrics').getAttribute(`data-${axis}`))
  if (Math.abs(target - start) < 0.35) return
  const sign = Math.sign(target - start)
  const key = axis === 'x' ? sign > 0 ? 'KeyD' : 'KeyA' : sign > 0 ? 'KeyS' : 'KeyW'
  if (sprint) await page.keyboard.down('Shift')
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(({ axis, target, sign }) =>
      sign * (Number(document.querySelector<HTMLElement>('#metrics')?.dataset[axis]) - target) >= -0.3,
    { axis, target, sign }, { timeout: 16_000 })
  } finally {
    await page.keyboard.up(key)
    if (sprint) await page.keyboard.up('Shift')
  }
}

test('registra um relato, compara uma hipótese e recupera a cópia anterior do diário', async ({ page }) => {
  await page.goto('./')
  const metrics = page.locator('#metrics')
  const dialog = page.getByRole('dialog', { name: 'Diário de Blackwood' })
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('canvas').focus()
  await walkTo(page, 'x', -1.65)
  await walkTo(page, 'z', 5.85)
  await expect(page.getByRole('button', { name: 'Investigar (I)' })).toBeVisible()
  await page.keyboard.press('KeyI')
  await expect(metrics).toHaveAttribute('data-clues', '1')

  await page.keyboard.press('KeyJ')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Pistas', exact: true }).click()
  await expect(dialog.getByText('Bilhete no acostamento')).toBeVisible()
  await expect(dialog.getByText('Relato inconclusivo', { exact: false })).toBeVisible()
  await dialog.getByRole('button', { name: 'Bestiário', exact: true }).click()
  await expect(dialog.getByRole('listitem')).toHaveCount(5)
  await dialog.getByRole('button', { name: 'Caso', exact: true }).click()
  await dialog.getByLabel('Hipótese').selectOption('lobisomem')
  await expect(dialog.getByRole('button', { name: 'Confirmar diagnóstico' })).toBeDisabled()
  await expect(dialog.getByText('Registro salvo neste navegador.')).toBeVisible()
  const z = await metrics.getAttribute('data-z')
  await page.keyboard.down('KeyW')
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 250)))
  await expect(metrics).toHaveAttribute('data-z', z!)
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.reload()
  await page.getByRole('button', { name: 'Diário e bestiário' }).click()
  await expect(dialog.getByLabel('Hipótese')).toHaveValue('lobisomem')
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-estradas-das-trevas')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('investigation', 'readwrite')
      tx.objectStore('investigation').put({ schemaVersion: 99 }, 'quarto-12')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }))
  await page.reload()
  await page.getByRole('button', { name: 'Diário e bestiário' }).click()
  await expect(dialog.getByText('Registro recuperado da cópia anterior.')).toBeVisible()
  await expect(dialog.getByLabel('Hipótese')).toHaveValue('')
  await dialog.getByRole('button', { name: 'Pistas', exact: true }).click()
  await expect(dialog.getByText('Bilhete no acostamento')).toBeVisible()
})

test('usa EMF no motel, cruza a chave com a manifestação e restaura o diagnóstico', async ({ page }) => {
  test.setTimeout(85_000)
  const uncaught: string[] = []
  page.on('pageerror', error => uncaught.push(error.message))
  await page.goto('./')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready', 'true')
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar' }).click()
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() =>
      Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -98.4, undefined, { timeout: 33_000 })
  } finally {
    await page.keyboard.up('KeyW')
  }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 6500 }).toBeLessThanOrEqual(0.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walkTo(page, 'z', -124.7)
  await walkTo(page, 'x', 19, true)
  await expect(page.getByRole('button', { name: 'Entrar no local: Motel Alvorada' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'motel')
  await walkTo(page, 'x', -1.15)
  await walkTo(page, 'z', -0.5)
  await expect(page.locator('#evidence-reading')).toContainText('Pulso na recepção')
  await page.keyboard.press('KeyI')
  await expect(page.locator('#evidence-reading')).toContainText('Use Detector EMF')
  await expect(metrics).toHaveAttribute('data-clues', '0')
  await page.getByRole('combobox', { name: 'Ferramenta', exact: true }).selectOption('emf')
  await expect(page.locator('#evidence-reading')).toContainText('EMF 5/5')
  await page.getByRole('button', { name: 'Investigar (I)' }).click()
  await expect(metrics).toHaveAttribute('data-clues', '1')
  await walkTo(page, 'z', 3.25)
  await walkTo(page, 'x', -3.12)
  await expect(page.getByRole('button', { name: 'Sair do interior' })).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room', 'outdoor')
  await walkTo(page, 'x', 27, true)
  await walkTo(page, 'z', -123.85)
  await expect(page.locator('#evidence-reading')).toContainText('Chave do quarto 12')
  await page.getByRole('combobox', { name: 'Ferramenta', exact: true }).selectOption('inspect')
  await page.getByRole('button', { name: 'Investigar (I)' }).click()
  await expect(metrics).toHaveAttribute('data-clues', '2')

  await page.keyboard.press('KeyJ')
  const dialog = page.getByRole('dialog', { name: 'Diário de Blackwood' })
  const confirm = dialog.getByRole('button', { name: 'Confirmar diagnóstico' })
  await dialog.getByLabel('Hipótese').selectOption('demonio')
  await expect(confirm).toBeDisabled()
  await dialog.getByLabel('Hipótese').selectOption('fantasma')
  await expect(confirm).toBeEnabled()
  await confirm.click()
  await expect(dialog.getByText('Diagnóstico confirmado · Fantasma')).toBeVisible()
  await expect(dialog.getByText('Registro salvo neste navegador.')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Diário e bestiário' }).click()
  await expect(dialog.getByText('Diagnóstico confirmado · Fantasma')).toBeVisible()
  expect(uncaught).toEqual([])
})
