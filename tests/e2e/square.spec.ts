import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { walkTo } from '../fixtures/walk'

async function visit(page: Page, safe: boolean) {
  const seed=1050
  await seedCampaign(page,safe?{...newCampaign(seed),circuit:7,shaft:'safe'}:newCampaign(seed))
  await page.evaluate(seed=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:-23.3+i*1.2,z:-1406.85,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:2,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:-1366,yaw:0},yaw:0}}))
  },seed)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyN')
  await page.locator('#side-tab').click()
  await page.getByText('Seguir a Praça do Turno no GPS').click()
  await expect(metrics).toHaveAttribute('data-gps','square')
  return metrics
}

test('Bia guarda as canecas antes da evacuação e não entrega recibo',async({page})=>{
  await visit(page,false)
  await page.locator('#neighbor-action').click()
  await expect(page.locator('#line-title')).toContainText('Bia')
  await expect(page.locator('#line-content')).toContainText('canecas')
  await page.locator('#line-dialog [data-return]').click()
  await page.setViewportSize({width:360,height:740})
  await page.locator('#square-action').click()
  await expect(page.locator('#square-clues')).toContainText('Poço Nove')
  await expect(page.locator('#square-options button')).toHaveCount(1)
  await expect(page.locator('#square-back')).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(page.locator('#square-dialog')).toBeHidden()
})

test('reúne as pistas, espera o turno, corrige a sintonia e retoma o caso concluído',async({page})=>{
  test.setTimeout(75000)
  const m=await visit(page,true)
  const action=page.locator('#square-action'),back=page.locator('#square-back')
  const press=async()=>{
    await expect(action).toHaveAttribute('data-primary','E')
    await page.keyboard.press('KeyE')
    await expect(page.locator('#square-dialog')).toBeVisible()
  }
  await press()
  await page.getByText('Guardar recibo de Lara').click()
  await expect(page.locator('#square-result')).toContainText('Pista salva')
  await back.click()
  await expect(m).toHaveAttribute('data-frequency','1')
  await press()
  await page.getByText('Esperar até 20:30').click()
  await expect(page.locator('#square-dialog')).toBeHidden()
  await walkTo(page,'x',-15.4)
  await press()
  await page.getByText('Ouvir a faixa AM').click()
  await expect(page.locator('#square-result')).toContainText('receptor')
  await page.getByText('Copiar anotação de Davi').click()
  await expect(page.locator('#square-result')).toContainText('Pista salva')
  await back.click()
  await expect(m).toHaveAttribute('data-frequency','3')
  await walkTo(page,'z',-1400)
  await walkTo(page,'x',-19)
  await press()
  const transmit=page.getByText('Transmitir resposta')
  await transmit.click()
  await expect(page.locator('#square-result')).toContainText('estática')
  await page.locator('#square-higher').click()
  await page.locator('#square-higher').click()
  await expect(page.locator('#square-display')).toHaveText('710 kHz')
  if(process.env.PLAZA_SHOTS)await page.screenshot({path:process.env.PLAZA_SHOTS+'/dial.png'})
  await transmit.click()
  await expect(page.locator('#square-result')).toContainText('Caso encerrado')
  await back.click()
  await expect(m).toHaveAttribute('data-frequency','7')
  await page.reload()
  await expect(m).toHaveAttribute('data-ready','true',{timeout:25000})
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyN')
  await page.locator('#side-tab').click()
  await expect(page.locator('.square-card')).toContainText('A chamada terminou')
})
