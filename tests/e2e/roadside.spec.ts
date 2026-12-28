import {expect,test} from '@playwright/test'
import {newCampaign} from '../../src/missions/campaign'
import {prison,stations} from '../../src/world/region/places'
import {seedCampaign} from '../fixtures/campaign-save'
import {walkTo} from '../fixtures/walk'

for (const site of [...stations,prison]) test('visita pela rodovia · '+site.name,async({page})=>{
  test.setTimeout(95000)
  const errors:string[]=[]
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', m=>{if(m.type()==='error') errors.push(m.text())})
  await seedCampaign(page,{...newCampaign(1050),epitaph:1})
  await page.evaluate(({x,z})=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:x-i*1.2,z,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed:1050,updated:Date.now(),seconds:10,
      position:{actor:'jim',yaw:0,members,crew:'partners',car:{x,z:z+5,yaw:Math.PI/2}}}))
  },site.doors[0]!.outside)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await expect(page.locator('#place-action')).toBeEnabled()
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room',site.id)
  if(site===prison) {
    await walkTo(page,'x',0)
    await walkTo(page,'z',15.2)
    await walkTo(page,'x',13.3)
    await expect(page.locator('#epitaph-action')).toHaveText('Copiar a inscrição da cela')
    await page.keyboard.press('KeyE')
    await expect(page.locator('#radio-line')).toContainText('Gaveta 17')
    await walkTo(page,'z',15.2)
    await walkTo(page,'x',0)
    await walkTo(page,'z',-17.5)
    await walkTo(page,'x',6)
    await expect(page.locator('#epitaph-action')).toContainText('Fotografar')
    await page.keyboard.press('KeyE')
    await expect(page.locator('#radio-line')).toContainText('Inês Vale')
    await walkTo(page,'x',0)
    await walkTo(page,'z',-21,true)
    await page.keyboard.press('KeyE')
    await expect(page.locator('#radio-line')).toContainText('Elias')
  } else {
    await page.keyboard.press('KeyL')
    await expect(page.locator('#services-goods')).toBeVisible()
    await expect(page.locator('#services-garage')).toBeVisible()
  }
  expect(errors).toEqual([])
})

for (const stage of [0,2]) test('cemitério · '+(stage ? 'devolve a placa' : 'descobre o caso'), async({page})=>{
  const state = newCampaign(1050)
  await seedCampaign(page,stage ? {...state,epitaph:stage} : state)
  await page.evaluate(stage=>{
    const x=stage ? -23 : -10, z=stage ? -1007 : -999
    const members=['jim','sam','bob'].map((id,i)=>({id,x:x+i*1.1,z,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed:1050,updated:Date.now(),seconds:10,
      position:{actor:'jim',yaw:0,members,crew:'partners',car:{x:-6,z:-1000,yaw:0}}}))
  },stage)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:25000})
  await expect(page.locator('#epitaph-action')).toBeVisible()
  if (stage) await page.locator('#epitaph-action').click()
  else await page.keyboard.press('KeyE')
  await expect(page.locator('#radio-line')).toContainText(stage ? 'kit médico' : 'registro')
  await expect(page.locator('#epitaph-action')).toBeHidden()
  await expect(page.locator('#viewport canvas')).toBeFocused()
  await page.keyboard.press('KeyM')
  await expect(page.locator('#epitaph-guide')).toBeVisible()
  await expect(page.locator('#epitaph-guide')).toContainText('Primeira cela')
})

test('Inês reconhece a carta mesmo depois do caso principal',async({page})=>{
  await seedCampaign(page,{...newCampaign(1050),epitaph:3,valeLetter:2})
  await page.evaluate(()=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:11-i*1.2,z:-918,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed:1050,updated:Date.now(),seconds:10,
      position:{actor:'jim',yaw:0,members,crew:'partners',car:{x:5.2,z:-913,yaw:0}}}))
  })
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#contact-action')).toContainText('Inês Vale')
  await page.locator('#contact-action').click()
  const action=page.getByRole('button',{name:'Mostrar a carta de Elias a Inês'})
  await action.click()
  await expect(page.locator('#network-content')).toContainText('Reconheci a letra')
  await expect(action).toHaveCount(0)
})
