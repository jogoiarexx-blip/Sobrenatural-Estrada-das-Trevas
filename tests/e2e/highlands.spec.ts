import { expect,test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { roadNodes } from '../../src/world/region/roads'
import { spanX } from '../../src/world/region/highlands'

async function resume(page:Page,x:number,z:number) {
  await seedCampaign(page,newCampaign(1050))
  await page.evaluate(({x,z})=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x,z,hp:100,facing:0,seat:['driver','front'][i]}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed:1050,updated:Date.now(),seconds:25,
      position:{actor:'jim',members,crew:'partners',car:{x,z,yaw:0},yaw:0}}))
  },{x,z})
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-seat','driver',{timeout:20000})
  // Saved metrics can appear before the startup shader pass and input unlock.
  await expect(page.locator('#status')).toHaveClass(/scene-ready/,{timeout:25000})
  await expect(page.locator('#game-interface:not([inert])')).toBeVisible()
  await page.locator('#viewport canvas').focus()
}

test('Estrada da Serra • o GPS muda a rota e o sedã atravessa a Ponte Alta',async({page})=>{
  test.setTimeout(70000)
  await resume(page,spanX,-1254)
  const m=page.locator('#metrics')
  await expect(page.locator('#gps-region')).toHaveText('Estrada da Serra')
  await page.keyboard.press('KeyM')
  await page.locator('#gps-destination').selectOption('raven-falls')
  await page.locator('#gps-road').selectOption('ridge')
  await expect(page.locator('#gps-status')).toContainText('Estrada da Serra')
  if(process.env.QA_SERRA)await page.screenshot({path:process.env.QA_SERRA+'/gps.png'})
  await page.locator('#gps-close').click()
  if(process.env.QA_SERRA)await page.screenshot({path:process.env.QA_SERRA+'/bridge.png'})
  await page.keyboard.down('KeyW')
  try{
    await expect.poll(async()=>Number(await m.getAttribute('data-car-z')),{timeout:27000}).toBeLessThan(-1289)
  }finally{await page.keyboard.up('KeyW')}
  await expect(m).toHaveAttribute('data-seat','driver')
  await expect(m).toHaveAttribute('data-riders',/sam/)
})

test('Vila das Águas • parada de serviço e destinos da serra',async({page})=>{
  test.setTimeout(50000)
  const {x,z}=roadNodes.waterVillage
  await resume(page,x,z)
  const local=page.locator('#local-service')
  await expect(local).toHaveAttribute('data-primary','E',{timeout:12000})
  if(process.env.QA_SERRA)await page.screenshot({path:process.env.QA_SERRA+'/pumps.png'})
  await page.keyboard.press('KeyE')
  await expect(page.locator('#services-dialog')).toContainText('Vila das Águas')
  await page.keyboard.press('Escape')
  await page.keyboard.press('KeyM')
  for(const id of ['pineVillage','waterVillage','foundry','bunker'] as const){
    await page.locator('#gps-destination').selectOption(id)
    await expect(page.locator('#gps-status')).toContainText(roadNodes[id].name)
  }
})
