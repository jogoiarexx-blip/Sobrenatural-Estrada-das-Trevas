import { test, expect } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'

test('Frequência 17 • perseguição ao acelerar na estrada à noite',async({page})=>{
  test.setTimeout(65000)
  const seed = 1050
  await seedCampaign(page,{...newCampaign(seed),world:{minute:1280,roadside:0}})
  await page.evaluate(seed=>{
    const members = ['jim','sam','bob'].map((id,i)=>({id,x:2,z:-430,hp:100,facing:0,seat:['driver','front'][i]}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:10,
      position:{actor:'jim',members,crew:'partners',car:{x:2,z:-430,yaw:0},yaw:0}}))
  },seed)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await expect(metrics).toHaveAttribute('data-phantom-count','0')
  await page.locator('#viewport canvas').focus()
  await page.keyboard.down('KeyW')
  try {
    await expect(metrics).toHaveAttribute('data-phantom-count','1',{timeout:25000})
  } finally {
    await page.keyboard.up('KeyW')
  }
})
