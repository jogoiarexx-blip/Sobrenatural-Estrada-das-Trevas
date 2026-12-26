import {expect,test} from '@playwright/test'

test('aplica cada tamanho de renderização uma vez e ignora eventos duplicados',async({page})=>{
  await page.goto('./?modo=cp00')
  await expect(page.getByRole('status')).toHaveText('Cena técnica CP00 pronta.')
  const results = await page.evaluate(async()=>{
    const canvas = document.querySelector<HTMLCanvasElement>('#viewport canvas')!
    const select = document.querySelector<HTMLSelectElement>('#quality')!
    const frame = () => new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    select.value = 'low'
    select.dispatchEvent(new Event('change'))
    await frame()
    await frame()
    const writes = {width:0,height:0}
    for(const key of ['width','height'] as const) {
      const descriptor = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key)!
      Object.defineProperty(canvas,key,{
        configurable:true,get:()=>descriptor.get!.call(canvas),
        set(value:number){writes[key]++;descriptor.set!.call(canvas,value)},
      })
    }
    const sizes = []
    for(const [quality,ratio] of [['medium',.9],['high',1],['ultra',1.15],['low',.8]] as const){
      select.value = quality
      for(let i=0;i<3;i++) select.dispatchEvent(new Event('change'))
      await frame()
      sizes.push([canvas.width,canvas.height,Math.floor(canvas.parentElement!.clientWidth*ratio),Math.floor(canvas.parentElement!.clientHeight*ratio)])
    }
    return {writes,sizes}
  })
  console.log(JSON.stringify(results))
  for(const [w,h,expectedW,expectedH] of results.sizes)expect([w,h]).toEqual([expectedW,expectedH])
  expect(results.writes).toEqual({width:4,height:4})
})
