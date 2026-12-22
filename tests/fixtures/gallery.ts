import {expect} from '@playwright/test'
import type {Page} from '@playwright/test'
import {newCampaign} from '../../src/missions/campaign'
import {seedCampaign} from './campaign-save'
import {walkTo} from './walk'

export async function enter(page:Page,powered=false) {
  const seed=1050
  await seedCampaign(page,powered?{...newCampaign(seed),circuit:7}:newCampaign(seed))
  await page.evaluate(seed=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:-20+i*1.2,z:-1514.7,hp:100,facing:Math.PI}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:2,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:-1410,yaw:0},yaw:0}}))
  },seed)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await expect(page.locator('#status')).toHaveClass(/scene-ready/,{timeout:25000})
  await expect(page.locator('#game-interface:not([inert])')).toBeVisible()
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyN')
  await page.locator('#side-tab').click()
  await page.getByText(powered?'Seguir o Poço Nove no GPS':'Seguir os túneis no GPS').click()
  await expect(metrics).toHaveAttribute('data-gps','gallery')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room','galeria',{timeout:16000})
  await walkTo(page,'x',0)
  await walkTo(page,'z',-4.5)
  await expect(page.locator('#train-action')).toHaveAttribute('data-primary','E')
  return metrics
}

// Cross the open landing between the pillar and the cabinet before approaching
// the switch. Turning while sprinting beside the cabinet can hit its side.
export async function approachSwitch(page:Page) {
  await walkTo(page,'z',-12,true)
  await walkTo(page,'x',0)
  await walkTo(page,'z',-10.5)
}
