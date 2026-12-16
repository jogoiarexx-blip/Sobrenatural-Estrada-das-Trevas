import { expect, test } from '@playwright/test'
import { applyCampaign, newCampaign } from '../../src/missions/campaign'
import { regions, shots } from '../../src/road/route'
import { seedCampaign } from '../fixtures/campaign-save'

test('Rodovia 17 • estabilidade contínua do menu',async({page})=>{
  const duration=1_800_000
  test.setTimeout(duration+125000)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text().slice(0,300))})
  let state=newCampaign(1050)
  for(const sign of [0,1]) state=applyCampaign(state,{type:'fixed-evidence',species:'wendigo',sign})
  for(const species of ['wendigo','fantasma'] as const) state=applyCampaign(state,{type:'fixed-settle',species})
  await seedCampaign(page,{...state,season:{step:5,clues:0,witness:'guardioes',moon:'freed'}})
  await page.goto('./')
  await expect(page.locator('#last-run')).toContainText('Sangue na Mina')
  const screen=page.locator('#road-screen')
  await expect(screen).toHaveAttribute('data-shot','frente',{timeout:20000})
  await page.keyboard.press('ArrowDown')
  const session=await page.context().newCDPSession(page)
  const seen=new Set<string>(),areas=new Set<string>(),drivers=new Set<string>(),events=new Set<string>()
  let textures=0,geometry=0,calls=0,previous=-1,stalls=0
  const begin=Date.now()
  let report=0,collect=0
  const heap:number[]=[]
  while(true){
    const stats=await screen.evaluate(el=>({...el.dataset}))
    const time=Date.now()-begin
    seen.add(stats.shot!)
    areas.add(stats.area!)
    drivers.add(stats.driver!)
    if(stats.event) events.add(stats.event)
    geometry=Math.max(geometry,Number(stats.geometry))
    textures=Math.max(textures,Number(stats.textures))
    calls=Math.max(calls,Number(stats.calls))
    if(Number(stats.frames)===previous) stalls++
    previous=Number(stats.frames)
    if(time>=collect || time>=duration){
      await session.send('HeapProfiler.collectGarbage')
      heap.push((await session.send('Runtime.getHeapUsage')).usedSize)
      collect=time+295000
    }
    if(time>=report || time>=duration){
      console.log(JSON.stringify({time,frames:previous,travel:stats.travel,shots:seen.size,regions:areas.size,drivers:[...drivers],events:[...events],textures,geometry,calls,stalls,heap,errors:errors.length}))
      report=time+60000
    }
    if(time>=duration) break
    await page.waitForTimeout(1450)
  }
  await session.detach()
  expect(errors).toEqual([])
  expect([...seen]).toEqual(expect.arrayContaining([...shots]))
  expect([...areas]).toEqual(expect.arrayContaining(regions))
  expect([...drivers]).toEqual(expect.arrayContaining(['Jim','Bob']))
  expect(stalls).toBeLessThan(5)
  expect(geometry).toBeLessThan(80)
  expect(textures).toBeLessThan(12)
  expect(heap.at(-1)!-heap[1]!).toBeLessThan(8*1024*1024)
  await page.locator('#continue-game').click()
  await expect(page.locator('#road-screen canvas')).toHaveCount(0,{timeout:20000})
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:20000})
})
