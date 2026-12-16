import { seedCampaign } from '../fixtures/campaign-save'
import { newCampaign } from '../../src/missions/campaign'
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
  await expect(page.locator('#hunt-tell')).toContainText('círculo violeta')
  if (process.env.QA_TRACKS) await page.screenshot({path:process.env.QA_TRACKS+'/curse.png'})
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


test('diário distingue fontes, revela a conclusão e mantém a ficha ao recarregar', async ({ page }) => {
  test.setTimeout(50000)
  await page.addInitScript(() => document.addEventListener('sound-effect',event => {
    const key = (event as CustomEvent).detail.name
    if (key !== 'click') document.body.dataset.cue = key
  }))
  const state = newCampaign(1050)
  await seedCampaign(page, { ...state, fixedEvidence: { demonio: 3, lobisomem: 1, vampiro: 2 },
    phase:'accepted', evidence:5 })
  await page.goto('./?jogar=1')
  const journal = page.locator('#investigation-journal')
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await page.reload()
    await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:20000})
    await page.locator('#journal-open').click()
    await journal.getByRole('button',{name:'Caçadas',exact:true}).click()
    const record = (id:string) => journal.locator('[data-traces="'+id+'"]')
    await expect(record('demonio')).toContainText('Selo partido')
    await expect(record('demonio')).toContainText('Voz gravada')
    await expect(record('demonio')).toContainText('círculo violeta')
    await expect(record('lobisomem')).toContainText('Pegadas')
    await expect(record('lobisomem')).not.toContainText('Conclusão')
    await expect(record('vampiro')).toContainText('Folha de ponto')
    await journal.getByRole('button',{name:'Contratos',exact:true}).click()
    await expect(journal.locator('#contract-traces p')).toHaveCount(3)
    await expect(journal.locator('#contract-traces')).toContainText('Conclusão')
    if (process.env.QA_TRACKS) await page.screenshot({path:process.env.QA_TRACKS+'/dossier.png'})
    await journal.getByRole('button',{name:'Bestiário',exact:true}).click()
    await expect(journal.locator('.field-note')).toHaveCount(5)
    await expect(journal.locator('.field-note').last()).toContainText('imitação')
    await journal.getByRole('button',{name:'Ouvir sinal · Wendigo'}).click()
    await expect(page.locator('body')).toHaveAttribute('data-cue','wendigo')
  }
})
