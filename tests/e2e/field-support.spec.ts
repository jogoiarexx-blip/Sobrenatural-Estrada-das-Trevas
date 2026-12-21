import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { walkTo } from '../fixtures/walk'
import { seedCampaign } from '../fixtures/campaign-save'

async function enter(page: Page, x: number, z: number, vampire = false, demon = false) {
  const seed = 1050
  await seedCampaign(page, {...newCampaign(seed), fixedEvidence: vampire ? {vampiro:3} : demon ? {demonio:3} : {}})
  await page.evaluate(({seed,x,z})=>{
    const members = ['jim','sam','bob'].map((id,i)=>({id,x:x+i*1.5,z:z+1.3*i,hp:100,facing:Math.PI}))
    localStorage.setItem('sobrenatural-rota', JSON.stringify({seed,updated:Date.now(),seconds:2,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:z+12,yaw:0},yaw:0}}))
  },{seed,x,z})
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:25000})
}
async function order(page:Page, name:string) {
  await page.locator('#team-menu summary').click()
  await page.getByLabel('Ordem para').selectOption('sam')
  await page.getByRole('button',{name,exact:true}).click()
}

test('Sam registra vestígios da caçada sem iniciar o confronto',async({page})=>{
  await enter(page,15,-266)
  await order(page,'Investigar pistas')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-hunt-evidence','3',{timeout:20000})
  await expect(metrics).toHaveAttribute('data-hunt','')
  await order(page,'Aguardar')
  await expect(page.getByLabel('Estado da equipe')).toContainText('Sam · 100 PV · Aguardar')
  await page.reload()
  await expect(metrics).toHaveAttribute('data-hunt-evidence','3',{timeout:25000})
})

test('cobertura não ataca antes da preparação e usa munição na caçada',async({page})=>{
  test.setTimeout(60000)
  await enter(page,-17,-237,true)
  const metrics=page.locator('#metrics')
  await page.getByRole('button',{name:'Iniciar caçada'}).click()
  await expect(metrics).toHaveAttribute('data-hunt','vampiro')
  await order(page,'Dar cobertura')
  await expect(metrics).toHaveAttribute('data-hunt-hp','240,240')
  await walkTo(page,'x',-22)
  await walkTo(page,'z',-241)
  await page.getByRole('button',{name:'Neutralizar ninho'}).click()
  // Keep moving away from the creatures while Sam finds a firing angle.
  await walkTo(page,'z',-234,true)
  await walkTo(page,'x',-14,true)
  await expect.poll(async()=>{
    const hp=(await metrics.getAttribute('data-hunt-hp'))?.split(',').map(Number)??[]
    return hp.some(value=>value>0&&value<240)
  },{timeout:15000}).toBe(true)
  await expect(metrics).toHaveAttribute('data-hunt','vampiro')
})

test('ordem Proteger líder divide o impacto sem imunidade ou cura gratuita',async({page})=>{
  test.setTimeout(45000)
  await enter(page,-17,-237,true)
  const metrics=page.locator('#metrics')
  await order(page,'Proteger líder')
  await page.getByRole('button',{name:'Iniciar caçada'}).click()
  await expect(metrics).toHaveAttribute('data-hunt','vampiro')
  await expect.poll(async()=>Number(await metrics.getAttribute('data-guard')),{timeout:15000}).toBeGreaterThan(0)
  await expect.poll(async()=>Number(await metrics.getAttribute('data-jim-hp'))).toBeLessThan(100)
  await expect.poll(async()=>Number(await metrics.getAttribute('data-sam-hp'))).toBeLessThan(100)
  await order(page,'Aguardar')
  await expect(page.getByLabel('Estado da equipe')).toContainText('Aguardar')
})

test('Sam esquiva da maldição anunciada enquanto cobre o líder',async({page})=>{
  test.setTimeout(45000)
  await enter(page,19,-269,false,true)
  const metrics=page.locator('#metrics')
  await order(page,'Proteger líder')
  await page.getByRole('button',{name:'Iniciar caçada'}).click()
  await expect(metrics).toHaveAttribute('data-hunt','demonio')
  await expect.poll(async()=>Number(await metrics.getAttribute('data-sam-evade')),{timeout:15000}).toBeGreaterThan(0)
  // Proteção física não absorve maldições nem inicia banimento automaticamente.
  await expect(metrics).toHaveAttribute('data-guard','0')
  await expect(metrics).toHaveAttribute('data-hunt','demonio')
  await expect(page.getByRole('button',{name:'Ativar selo'})).toBeVisible()
})
