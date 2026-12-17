import {expect,test} from '@playwright/test'
import type {Page} from '@playwright/test'
import {newCampaign} from '../../src/missions/campaign'
import {seedCampaign} from '../fixtures/campaign-save'
import {walkTo} from '../fixtures/walk'

async function enter(page:Page) {
  const seed=1050
  await seedCampaign(page,newCampaign(seed))
  await page.evaluate(seed=>{
    const members=['jim','sam','bob'].map((id,i)=>({id,x:-20+i*1.2,z:-1514.7,hp:100,facing:Math.PI}))
    localStorage.setItem('sobrenatural-rota',JSON.stringify({seed,updated:Date.now(),seconds:2,
      position:{actor:'jim',members,crew:'partners',car:{x:0,z:-1410,yaw:0},yaw:0}}))
  },seed)
  await page.addInitScript(()=>history.replaceState({resumeTravel:true},''))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyN')
  await page.locator('#side-tab').click()
  await page.getByText('Seguir os túneis no GPS').click()
  await expect(metrics).toHaveAttribute('data-gps','gallery')
  await page.keyboard.press('KeyG')
  await expect(metrics).toHaveAttribute('data-room','galeria',{timeout:16000})
  await walkTo(page,'x',0)
  await walkTo(page,'z',-4.5)
  await expect(page.locator('#train-action')).toHaveAttribute('data-primary','E')
  return metrics
}

test('Abaixo da linha • os dois ramais, chave geral, saída e salvamento',async({page})=>{
  test.setTimeout(160000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  const m=await enter(page)
  const shot=async(name:string)=>{
    if(process.env.DRIFT_SHOTS) await page.screenshot({path:process.env.DRIFT_SHOTS+'/'+name+'.png'})
  }
  const walk=(axis:'x'|'z',target:number,sprint=false)=>walkTo(page,axis,target,sprint)
  const trigger=async(name:string,value:string)=>{
    const key=page.locator('#depth-action')
    await expect(key).toHaveAttribute('data-primary','E')
    await expect(key).toContainText(name)
    await page.keyboard.press('KeyE')
    await expect(m).toHaveAttribute('data-circuit',value)
  }
  await walk('x',-2.93)
  await walk('z',-12)
  await expect(m).toHaveAttribute('data-shadow','chasing')
  await shot('chase')
  await page.keyboard.press('KeyF')
  await expect(page.locator('#depth-light')).toHaveAttribute('aria-pressed','true')
  await shot('light')
  await expect(m).toHaveAttribute('data-shadow','faded')
  await walk('z',-29,true)
  await shot('relay')
  await trigger('âmbar','1')
  await walk('z',-35)
  await walk('x',2.94)
  await page.keyboard.down('KeyK')
  try {
    await walk('z',-29)
    await expect(m).toHaveAttribute('data-listener','waiting')
    await shot('blue')
    await trigger('azul','3')
  } finally { await page.keyboard.up('KeyK') }
  await walk('z',-10.65,true)
  await walk('x',0)
  await trigger('chave geral','7')
  await shot('safe')
  await walk('x',-2.98)
  await walk('z',-4.55)
  await walk('x',0)
  await walk('z',7.35,true)
  await walk('x',-2.6)
  await page.keyboard.press('KeyG')
  await expect(m).toHaveAttribute('data-room','outdoor')
  await expect(page.locator('#depth-hud')).toBeHidden()
  await page.reload()
  await expect(m).toHaveAttribute('data-ready','true',{timeout:25000})
  await page.locator('#viewport canvas').focus()
  await page.keyboard.press('KeyN')
  await page.locator('#side-tab').click()
  await expect(page.locator('.depth-card')).toContainText('Energia restaurada')
  expect(errors).toEqual([])
})

test('Ramal azul primeiro • o barulho atrai o Cego e os botões funcionam em tela compacta',async({page})=>{
  test.setTimeout(150000)
  const m=await enter(page)
  await page.setViewportSize({width:800,height:450})
  const lever=page.locator('#depth-action')
  await walkTo(page,'x',2.92)
  await walkTo(page,'z',-20,true)
  await expect(m).toHaveAttribute('data-jim-hp','86',{timeout:12000})
  await walkTo(page,'z',-29)
  await expect(lever).toBeInViewport()
  await expect(page.locator('#place-status')).toBeHidden()
  if(process.env.DRIFT_SHOTS) await page.screenshot({path:process.env.DRIFT_SHOTS+'/compact.png'})
  await lever.click()
  await expect(m).toHaveAttribute('data-circuit','2')
  await walkTo(page,'z',-35)
  await walkTo(page,'x',-2.94)
  await walkTo(page,'z',-29)
  await lever.click()
  await expect(m).toHaveAttribute('data-circuit','3')
  await walkTo(page,'z',-10.65,true)
  await walkTo(page,'x',0)
  await lever.click()
  await expect(m).toHaveAttribute('data-circuit','7')
  await expect(m).toHaveAttribute('data-shadow','faded')
  await expect(m).toHaveAttribute('data-listener','faded')
})
