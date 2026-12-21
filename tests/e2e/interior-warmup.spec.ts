import { expect,test } from '@playwright/test'
import { applyCampaign,newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { approachBunker,nearBunker } from '../fixtures/bunker'

test('pré-aquece a lanterna e os interiores; dez entradas e saídas liberam recursos',async({page})=>{
  const duration=Number(process.env.CP17G_SOAK_MS ?? 0)
  test.setTimeout(120_000+duration)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  const eligible=applyCampaign(newCampaign(1050),{type:'fixed-settle',species:'fantasma'})
  await seedCampaign(page,applyCampaign(eligible,{type:'property',action:{kind:'unlock',site:'bunker'}}))
  await nearBunker(page)
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:25000})
  await page.locator('#team-menu summary').click()
  await page.getByRole('button',{name:'Aguardar',exact:true}).click()
  await page.locator('#viewport canvas').focus()
  await approachBunker(page)
  const value=async(name:string)=>Number(await metrics.getAttribute('data-'+name))
  const counts=async()=>({geometries:await value('geometries'),textures:await value('textures'),programs:await value('programs')})
  let initial:Awaited<ReturnType<typeof counts>>|undefined
  const session=duration>0 ? await page.context().newCDPSession(page) : undefined
  const heap:number[]=[]
  const start=Date.now()
  let nextHeap=0
  for(let i=0;i<10 || Date.now()-start<duration;i++){
    await page.keyboard.press('KeyG')
    await expect(metrics).toHaveAttribute('data-room','bunker')
    await expect(metrics).toHaveAttribute('data-room-shader-warmup',/^(ready|fallback)$/)
    await expect(metrics).toHaveAttribute('data-exterior-hidden','true')
    await page.keyboard.press('KeyY')
    await page.locator('#equipment-wheel [value=light]').click()
    await expect(metrics).toHaveAttribute('data-flashlight',i%2===0?'true':'false')
    if(i===0 && process.env.QA_CP17G_SCREEN) await page.screenshot({path:process.env.QA_CP17G_SCREEN})
    await expect(page.locator('#place-action')).toBeEnabled()
    await page.keyboard.press('KeyG')
    await expect(metrics).toHaveAttribute('data-room','outdoor')
    await expect(metrics).toHaveAttribute('data-exterior-hidden','false')
    await expect(metrics).toHaveAttribute('data-ready','true')
    await page.waitForTimeout(300)
    const sample=await counts()
    if(i===1) initial=sample
    if(initial){
      expect(sample.geometries).toBeLessThanOrEqual(initial.geometries+2)
      expect(sample.textures).toBeLessThanOrEqual(initial.textures)
      expect(sample.programs).toBeLessThanOrEqual(initial.programs+2)
    }
    if(session && i>=1 && Date.now()>=nextHeap){
      await session.send('HeapProfiler.collectGarbage')
      heap.push((await session.send('Runtime.getHeapUsage')).usedSize)
      nextHeap=Date.now()+30_000
    }
    console.log(JSON.stringify({cycle:i+1,...sample,shaderMs:await value('room-shader-warmup-ms'),heap:heap.at(-1)}))
  }
  if(session){
    await session.send('HeapProfiler.collectGarbage')
    heap.push((await session.send('Runtime.getHeapUsage')).usedSize)
    await session.detach()
    expect(heap.at(-1)!-heap[0]!).toBeLessThan(8*1024*1024)
  }
  console.log(JSON.stringify({duration:Date.now()-start,heap}))
  expect(errors).toEqual([])
})
