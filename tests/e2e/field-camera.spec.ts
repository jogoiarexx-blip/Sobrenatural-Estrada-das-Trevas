import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { walkTo } from '../fixtures/walk'
import { newCampaign } from '../../src/missions/campaign'
import { generateContract } from '../../src/missions/director'
import { seedCampaign } from '../fixtures/campaign-save'

async function restoreByTrace(page:Page,contract=false){
  let seed=1050
  if(contract) while(generateContract(seed,1).anchor!=='demonio') seed++
  const state=newCampaign(seed)
  await seedCampaign(page,contract?{...state,phase:'accepted'}:state)
  const sign=contract?generateContract(seed,1).site.signs![0].at:{x:15,z:-265}
  await page.evaluate(({seed,sign})=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:sign.x-4,z:sign.z+i*1.35,hp:100,facing:0}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:2,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:-251,yaw:0},yaw:0}}))
  },{seed,sign})
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:20000})
  await expect(page.locator('#field-camera')).toBeVisible({timeout:10000})
}

test('Câmera de campo • foco, engano, registro e álbum persistente na praça',async({page})=>{
  test.setTimeout(80000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await restoreByTrace(page)
  const camera=page.locator('#field-lens')
  const metrics=page.locator('#metrics')
  const shot=page.locator('#field-shutter')
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyC')
  await expect(camera).toHaveAttribute('data-exposed','true')
  await expect(shot).toBeDisabled()
  await expect(page.locator('#field-feedback')).toContainText('Aumente')
  await page.keyboard.press('Escape')
  await expect(page.locator('#viewport canvas')).toBeFocused()
  await expect(metrics).toHaveAttribute('data-hunt-evidence','0')
  await page.locator('#field-camera').click()
  await expect(camera).toHaveAttribute('data-exposed','true')
  const ring=page.locator('#field-dial')
  await ring.press('End')
  await expect(page.locator('#field-feedback')).toContainText('Reduza')
  await ring.press('Home')
  for(let i=0;i<12;i++) await ring.press('ArrowRight')
  await page.locator('#field-less').click()
  await expect(shot).toBeDisabled()
  await page.locator('#field-more').click()
  await expect(shot).toBeEnabled()
  await ring.press('Enter')
  const wrong=camera.getByText('Alguém tentou entrar')
  await wrong.click()
  await expect(page.locator('#field-feedback')).toContainText('fragmentos')
  await expect(metrics).toHaveAttribute('data-hunt-evidence','0')
  if(process.env.FIELD_SHOTS) await page.screenshot({path:process.env.FIELD_SHOTS+'/plate.png'})
  await camera.getByText('Algo rompeu o selo por dentro').click()
  await expect(page.locator('#field-feedback')).toContainText('Foto anexada')
  await page.locator('#field-leave').click()
  await expect(metrics).toHaveAttribute('data-hunt-evidence','1')
  await expect(metrics).toHaveAttribute('data-wallet','50000')
  await expect(page.locator('#field-camera')).toBeHidden()
  await expect(page.locator('#hunt-status')).toContainText('Confirmação')
  await page.reload()
  await expect(metrics).toHaveAttribute('data-hunt-evidence','1',{timeout:20000})
  await page.locator('#journal-open').click()
  await page.locator('[data-journal-tab=hunts]').click()
  const print=page.locator('[data-traces=demonio] .field-print')
  await expect(print).toHaveCount(1)
  await print.scrollIntoViewIfNeeded()
  await expect.poll(()=>print.locator('img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBe(360)
  await expect(print).toContainText('por dentro')
  await expect(page.locator('#contract-traces .field-print')).toHaveCount(0)
  if(process.env.FIELD_SHOTS) await page.screenshot({path:process.env.FIELD_SHOTS+'/album.png'})
  await page.locator('#journal-close').click()
  await page.locator('#viewport canvas').focus()
  await walkTo(page,'x',16)
  await walkTo(page,'z',-270)
  await page.keyboard.press('KeyB')
  await expect(metrics).toHaveAttribute('data-hunt-evidence','3')
  await expect(page.locator('#hunt-tell')).toContainText('círculo violeta')
  expect(errors).toEqual([])
})

test('Câmera de campo • a chapa do contrato não libera a caçada fixa',async({page})=>{
  test.setTimeout(55000)
  await page.setViewportSize({width:360,height:740})
  await restoreByTrace(page,true)
  await page.locator('#field-camera').click()
  await expect(page.locator('#field-lens')).toHaveAttribute('data-exposed','true')
  await page.locator('#field-dial').fill('4')
  await page.locator('#field-shutter').click()
  await expect.poll(()=>page.locator('#field-lens').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
  if(process.env.FIELD_SHOTS) await page.screenshot({path:process.env.FIELD_SHOTS+'/pocket.png'})
  await page.locator('#field-answers button').last().click()
  await expect(page.locator('#field-feedback')).toContainText('Foto anexada')
  await page.locator('#field-leave').click()
  await expect(page.locator('#metrics')).toHaveAttribute('data-hunt-evidence','1')
  await page.locator('#journal-open').click()
  await expect(page.locator('#contract-traces .field-print')).toHaveCount(1)
  await expect(page.locator('[data-traces=demonio] .field-print')).toHaveCount(0)
})

test('Câmera de campo • a evidência sobrevive à falta de espaço para a foto',async({page})=>{
  test.setTimeout(55000)
  await restoreByTrace(page)
  await page.evaluate(()=>{
    const save=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
      if(key.startsWith('sobrenatural-chapa-')) throw new DOMException('Sem espaço','QuotaExceededError')
      save.call(this,key,value)
    }
  })
  await page.locator('#field-camera').click()
  await page.locator('#field-dial').fill('4')
  await page.locator('#field-shutter').click()
  await page.locator('#field-answers button').last().click()
  await expect(page.locator('#field-feedback')).toContainText('Sem espaço para a miniatura')
  await page.locator('#field-leave').click()
  await page.reload()
  await expect(page.locator('#metrics')).toHaveAttribute('data-hunt-evidence','1',{timeout:20000})
  await page.locator('#journal-open').click()
  await page.locator('[data-journal-tab=hunts]').click()
  const entry=page.locator('[data-traces=demonio]')
  await expect(entry).toContainText('O selo se partiu por dentro')
  await expect(entry.locator('.field-print')).toHaveCount(0)
})
