import { test, expect } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'

test('Rodovia 17 • retomada noturna perto da primeira aparição',async({page})=>{
  const seed = 1050
  await seedCampaign(page,{...newCampaign(seed),world:{minute:1280,roadside:0}})
  await page.evaluate(seed=>{
    const members = ['jim','sam','bob'].map((id,i)=>({id,x:i*1.5,z:-324,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:10,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:-317,yaw:0},yaw:0}}))
  },seed)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-apparition-count','1',{timeout:30000})
})
