import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { boardHunter } from '../fixtures/driver'
import { walkTo } from '../fixtures/walk'

test('Foto Íris • o relato da mina permanece legível sobre o papel do diário', async ({ page }) => {
  await seedCampaign(page, { ...newCampaign(1050), gallery: 'resolved' })
  await page.goto('./?jogar=1')
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  const note = page.locator('.iris-card blockquote')
  await expect(note).toContainText('Na fita da mina')
  const contrast = await note.evaluate(el => {
    const { color, backgroundColor } = getComputedStyle(el)
    function luminance(rgb: string) {
      return rgb.match(/\d+/g)!.slice(0, 3).reduce((total, channel, i) => {
        const c = Number(channel) / 255
        const linear = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
        return total + linear * [.2126, .7152, .0722][i]!
      }, 0)
    }
    const a = luminance(color), b = luminance(backgroundColor)
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
  if (process.env.QA_IRIS) {
    await note.scrollIntoViewIfNeeded()
    await page.screenshot({ path: process.env.QA_IRIS + '/relato.png' })
  }
})

test('Foto Íris • foco, pista falsa, livro da igreja e continuidade do capítulo 6', async ({ page }) => {
  test.setTimeout(430_000)
  const veil = process.env.QA_IRIS_DELIVERY === 'veil'
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  const rooms: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.url())
    if (r.url().endsWith('-interior.json')) rooms.push(r.url().split('/').at(-1)!)
  })
  let state = newCampaign(1050)
  for (const sign of [0, 1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo', 'fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  await seedCampaign(page, { ...state, gallery: 'resolved', season: { step: 6, clues: 0, witness: 'guardioes' } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  const press = (key: string) => page.keyboard.press(key)
  const walk = (axis: 'x' | 'z', target: number, sprint = false) => walkTo(page, axis, target, sprint)
  async function door(room: string) {
    await press('KeyG')
    await expect(metrics).toHaveAttribute('data-room', room, { timeout: 13000 })
  }
  async function shot(name: string) {
    if (process.env.QA_IRIS) await page.screenshot({ path: process.env.QA_IRIS + '/' + name + '.png' })
  }
  const journal = page.locator('#season-content')
  const action = page.locator('#iris-action')
  const lens = page.locator('#iris-lens')
  const status = page.locator('#iris-status')
  const close = async () => {
    await press('Escape')
    await expect(page.locator('#viewport canvas')).toBeFocused()
  }
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 20000 })
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar', exact: true }).click()
  await press('KeyN')
  await expect(journal).toContainText('Na fita da mina')
  await journal.getByText('Seguir para o Foto Íris no GPS').click()
  await expect(metrics).toHaveAttribute('data-gps', 'iris')
  await page.setViewportSize({ width: 800, height: 450 })
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < -843, null, { timeout: 240000 })
  } finally { await page.keyboard.up('KeyW') }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 45000 }).toBeLessThanOrEqual(.35)
  await press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  await walk('x', -7.5, true)
  await walk('z', -885.6, true)
  await walk('x', -19, true)
  await page.setViewportSize({ width: 1280, height: 720 })
  await shot('exterior')
  await walk('z', -890.1)
  expect(rooms).toEqual([])
  await door('iris')
  await walk('x', 0)
  await walk('z', 3.29)
  await expect(action).toHaveAttribute('data-primary', 'E')
  await shot('estudio')
  await press('KeyE')
  await expect(lens).toBeVisible()
  await expect(page.locator('#iris-shutter')).toBeDisabled()
  await press('KeyE')
  await expect(status).toContainText('Aumente')
  async function focus(steps: number) {
    for (let i = 0; i < Math.abs(steps); i++) await press(steps > 0 ? 'ArrowRight' : 'ArrowLeft')
    await expect(lens).toHaveAttribute('data-sharp', 'true')
  }
  await press('2')
  await focus(8)
  await press('KeyE')
  await expect(status).toContainText('Pista falsa')
  await shot('retrato')
  await press('1')
  await focus(-4)
  await press('KeyE')
  await expect(status).toContainText('1/2')
  await shot('janela')
  await close()
  await expect(page.locator('body')).not.toHaveClass(/iris-open/)
  await expect(action).toBeEnabled()
  await press('KeyE')
  await expect(lens).toBeVisible()
  await page.setViewportSize({ width: 800, height: 450 })
  await focus(2)
  await page.locator('#iris-shutter').click()
  await expect(status).toContainText('leve as chapas')
  await expect(metrics).toHaveAttribute('data-gps', 'church')
  await shot('campanario')
  await close()
  await walk('z', 5.4)
  await walk('x', -2.86)
  await door('outdoor')
  await walk('x', -8, true)
  // Cross the open lot before turning toward the entrance. Sprinting
  // alongside the facade can put the hunter behind its corner on a slow frame.
  for (const z of [-913, -943, -962]) await walk('z', z, true)
  await walk('x', -17)
  await walk('z', -966.2)
  await door('igreja')
  expect(rooms).toEqual(['iris-interior.json', 'igreja-interior.json'])
  await walk('x', 0)
  await walk('z', -4.6)
  await walk('x', 3.38)
  await expect(action).toHaveAttribute('data-primary', 'E')
  await press('KeyE')
  const book = page.locator('#iris-book')
  await expect(book).toContainText('A mesma voz da fita')
  await book.getByText(veil ? 'Lacrar na paróquia' : 'Enviar a Inês Vale').click()
  await book.getByText('Voltar ao livro').click()
  await book.getByText(veil ? 'Enviar a Inês Vale' : 'Lacrar na paróquia').click()
  await shot('livro')
  await book.getByText('Confirmar entrega').click()
  await expect(book).toContainText('Caso encerrado')
  await close()
  await page.reload()
  await page.locator('#season-open').click()
  await expect(journal).toContainText('Vozes Emprestadas')
  await expect(journal).toContainText('Vestígios • 2 de 2')
  await expect(journal).toContainText('Os dois vestígios foram identificados')
  await page.locator('#side-tab').click()
  await expect(journal).toContainText(veil ? 'Inês sobrepõe os negativos' : 'Elias tranca as chapas')
  await journal.getByText('Álbum do Foto Íris').click()
  await expect(journal.getByText(/Pista falsa/)).toBeVisible()
  const prints = journal.locator('.iris-card img')
  await expect(prints).toHaveCount(3)
  await expect.poll(() => prints.first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(240)
  const flip = journal.locator('.iris-card figure').filter({ hasText: 'Janela' }).getByRole('button')
  await flip.click()
  await expect(flip).toHaveAttribute('aria-pressed', 'true')
  await shot('album')
  await flip.click()
  await expect(flip).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})
