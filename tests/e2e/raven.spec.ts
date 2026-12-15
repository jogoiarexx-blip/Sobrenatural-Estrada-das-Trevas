import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { boardHunter } from '../fixtures/driver'
import { changeQuality } from '../fixtures/quality'
import { sampleInterior } from '../fixtures/interior-sample'
import { walkTo } from '../fixtures/walk'

const benchmark = process.env.QA_INTERIOR_PERF === '1'
const shift = benchmark ? undefined : process.env.QA_RAVEN_SHIFT
test(benchmark ? 'Raven Falls • amostra no arquivo' : 'Raven Falls • da estação à Galeria do Eco', async ({ page }) => {
  test.setTimeout(620000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  const rooms: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.url())
    if (res.url().endsWith('-interior.json')) rooms.push(res.url().split('/').at(-1)!)
  })
  let state = newCampaign(1050)
  for (const sign of [0,1]) state = applyCampaign(state, { type: 'fixed-evidence', species: 'wendigo', sign })
  for (const species of ['wendigo','fantasma'] as const) state = applyCampaign(state, { type: 'fixed-settle', species })
  if (shift === 'night' || shift === 'day') {
    state = { ...state, world: { minute: shift === 'night' ? 1430 : 1980, roadside: 0 } }
  }
  await seedCampaign(page, { ...state, season: { step: 5, clues: 0, witness: 'guardioes', moon: 'freed' } })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  const key = (code: string) => page.keyboard.press('Key' + code)
  const walk = (axis: 'x' | 'z', target: number, sprint = false) => walkTo(page, axis, target, sprint)
  const enter = async (room: string) => {
    await key('G')
    await expect(metrics).toHaveAttribute('data-room', room, { timeout: 13000 })
  }
  async function shot(id: string) {
    if (process.env.QA_RAVEN_CAPTURES) await page.screenshot({ path: process.env.QA_RAVEN_CAPTURES + '/' + id + '.png' })
  }
  await expect(metrics).toHaveAttribute('data-ready', 'true', { timeout: 20000 })
  await page.locator('#team-menu summary').click()
  await page.getByRole('button', { name: 'Aguardar', exact: true }).click()
  if (!benchmark) {
    await key('N')
    await page.getByText('Seguir o trem no GPS').click()
    await expect(metrics).toHaveAttribute('data-gps', 'station')
  }
  await page.setViewportSize({ width: 800, height: 450 })
  await boardHunter(page, 'jim', 'driver')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(z => Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ) < z,
      benchmark ? -1452 : -1404, { timeout: 360000 })
  } finally { await page.keyboard.up('KeyW') }
  await expect.poll(async () => Math.abs(Number(await metrics.getAttribute('data-car-speed'))), { timeout: 45000 }).toBeLessThanOrEqual(.35)
  await key('F')
  await expect(metrics).toHaveAttribute('data-seat', 'foot')
  expect(rooms).toEqual([])
  if (benchmark) {
    await walk('z', -1484.55, true)
    await walk('x', -17, true)
    await enter('arquivo-mina')
    await walk('x', 0)
    await changeQuality(page, 'medium')
    await walk('z', -1.27)
    await shot('balcao')
    await sampleInterior(page, 'arquivo-mina')
    expect(errors).toEqual([])
    return
  }
  const panel = page.locator('#train-dialog')
  const open = async () => {
    await expect(page.locator('#train-action')).toHaveAttribute('data-primary', 'E')
    await key('E')
    await expect(panel).toBeVisible()
  }
  const close = async () => {
    await page.keyboard.press('Escape')
    await expect(page.locator('#viewport canvas')).toBeFocused()
  }
  await walk('z', -1438, true)
  await walk('x', -22, true)
  await page.setViewportSize({ width: 1280, height: 720 })
  await shot('estacao')
  await walk('z', -1442.7)
  await enter('estacao')
  await walk('x', 0)
  await shot('sala')
  await walk('z', -2.28)
  await open()
  if (shift === 'night') {
    await expect(panel).toContainText('anotação de Lia Nunes')
    await expect(panel.locator('summary')).toHaveCount(0)
  } else {
    await expect(panel).toContainText('LIA NUNES')
    await panel.getByText('Por que o trem parou de circular?').click()
  }
  await shot('bilhete')
  await panel.getByText('Guardar bilhete').click()
  await expect(metrics).toHaveAttribute('data-gps', 'mine')
  await close()
  await walk('z', 4.47)
  await walk('x', -3.64)
  await enter('outdoor')
  await walk('x', -8, true)
  await walk('z', -1461, true)
  await walk('z', -1484.7, true)
  await walk('x', -17, true)
  await enter('arquivo-mina')
  expect(rooms).toEqual(['estacao-interior.json', 'arquivo-mina-interior.json'])
  await walk('z', -.9)
  await open()
  await panel.getByRole('button', { name: /Ficha 14/ }).click()
  await expect(panel).toContainText('horário é outro')
  await panel.getByRole('button', { name: /Ficha 17/ }).click()
  await expect(panel).toContainText('outro carro')
  await shot('fichario')
  await panel.getByRole('button', { name: /Ficha 31/ }).click()
  await expect(panel).toContainText('PISTA REGISTRADA')
  await close()
  await walk('x', 0)
  await walk('z', -1.37)
  await expect(page.locator('#train-action')).toHaveAttribute('data-primary', 'E')
  await shot('arquivo')
  await page.setViewportSize({ width: 800, height: 450 })
  const roster = (await page.locator('#team-hud').boundingBox())!
  const prompt = (await page.locator('#train-action').boundingBox())!
  expect(prompt.x).toBeGreaterThan(roster.x + roster.width)
  expect(prompt.x + prompt.width).toBeLessThanOrEqual(800)
  await shot('compacto')
  await page.setViewportSize({ width: 1280, height: 720 })
  await open()
  if (shift === 'day') {
    await expect(panel).toContainText('anotação de Bento Luz')
    await expect(panel.locator('summary')).toHaveCount(0)
  } else await expect(panel).toContainText('BENTO LUZ')
  await panel.getByText('Copiar gravação e entregar lista').click()
  await expect(panel).toContainText('CASO ENCERRADO')
  await close()
  await open()
  await expect(panel.getByText('Copiar gravação e entregar lista')).toHaveCount(0)
  await close()
  await key('N')
  const journal = page.locator('#season-content')
  await expect(journal).toContainText('Vestígios • 1 de 2')
  await expect(journal).toContainText('Folha de ponto identificada')
  await journal.getByText('Seguir para a galeria no GPS').click()
  await expect(metrics).toHaveAttribute('data-gps', 'gallery')
  await walk('z', 3.89)
  await walk('x', -3.64)
  await enter('outdoor')
  await walk('x', -6, true)
  await walk('z', -1510, true)
  await walk('x', -20, true)
  await shot('galeria-entrada')
  await walk('z', -1514.7)
  await enter('galeria')
  expect(rooms.at(-1)).toBe('galeria-interior.json')
  await walk('x', -1.55)
  await shot('galeria')
  await walk('z', 2.5)
  await open()
  await panel.getByText('Registrar pista').click()
  await expect(panel).toContainText('PISTA REGISTRADA')
  await close()
  await walk('x', 2.55)
  await walk('z', -1.9)
  await open()
  await panel.getByText('Registrar pista').click()
  await expect(panel).toContainText('PISTA REGISTRADA')
  await close()
  await walk('x', 0)
  await walk('z', -4.8)
  await shot('mesa')
  await open()
  const identify = panel.getByText('Identificar gravação')
  await expect(identify).toBeDisabled()
  for (const [id, hint] of [['A', 'Falta uma pancada'], ['C', 'invertida'], ['B', 'CASO ENCERRADO']] as const) {
    await panel.getByRole('button', { name: new RegExp('Fita ' + id) }).click()
    if (id === 'B') await shot('fitas')
    await identify.click()
    await expect(panel).toContainText(hint)
  }
  await expect(metrics).toHaveAttribute('data-gps', 'mine')
  await close()
  await open()
  await expect(identify).toHaveCount(0)
  await close()
  await walk('z', 7.7)
  await walk('x', -2.6)
  await enter('outdoor')
  await page.reload()
  await page.locator('#season-open').click()
  await expect(journal).toContainText('Vestígios • 2 de 2')
  await expect(journal).toContainText('Gravação identificada')
  await page.locator('#side-tab').click()
  await journal.getByText('Documentos do turno').click()
  await expect(journal.getByText(/O último vagão/)).toBeVisible()
  await journal.getByText('Registros da galeria').click()
  await expect(journal.getByText(/o próprio Bob pergunta/)).toBeVisible()
  expect(errors).toEqual([])
})
