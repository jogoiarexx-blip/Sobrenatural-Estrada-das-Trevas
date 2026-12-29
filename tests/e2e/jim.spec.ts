import {expect,test} from '@playwright/test'
import {boardHunter} from '../fixtures/driver'

test('Jim usa o modelo articulado na corrida, ao volante e ao desembarcar',async({page})=>{
  test.setTimeout(90000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const assets:string[]=[]
  page.on('request',r=>{if(r.url().includes('/assets/jim/'))assets.push(r.url())})
  await page.goto('./?jogar=1')
  const m=page.locator('#metrics')
  await expect(m).toHaveAttribute('data-jim-model','ready',{timeout:45000})
  await expect(m).toHaveAttribute('data-jim-orm-format','rg8')
  await expect(m).toHaveAttribute('data-jim-texture-bytes','55924050')
  const shot=async(name:string)=>{
    if(process.env.JIM_SHOTS)await page.screenshot({path:process.env.JIM_SHOTS+'/'+name+'.png'})
  }
  await page.locator('#viewport canvas').focus()
  await shot('start')
  await boardHunter(page,'jim','driver')
  await expect(m).toHaveAttribute('data-jim-motion','driver')
  await page.keyboard.press('KeyY')
  await expect(m).toHaveAttribute('data-cabin','driver')
  await shot('inside')
  await page.keyboard.press('KeyY')
  await page.keyboard.press('KeyF')
  await expect(m).toHaveAttribute('data-jim-motion','foot')
  await page.keyboard.down('Shift')
  await page.keyboard.down('KeyW')
  try {
    await expect(m).toHaveAttribute('data-jim-motion','run')
    await shot('dash')
  } finally {
    await page.keyboard.up('KeyW')
    await page.keyboard.up('Shift')
  }
  await expect(m).toHaveAttribute('data-jim-motion','foot')
  await page.keyboard.press('Digit2')
  await expect(m).toHaveAttribute('data-hunter','sam')
  await page.keyboard.press('Digit1')
  await expect(m).toHaveAttribute('data-hunter','jim')
  await expect(m).toHaveAttribute('data-jim-model','ready')
  expect(assets.filter(path=>path.endsWith('jim.glb'))).toHaveLength(1)
  expect(errors).toEqual([])
})

test('se o GLB falhar, Jim continua jogável',async({page})=>{
  await page.route('**/jim/jim.glb',r=>r.abort())
  await page.goto('./?jogar=1')
  const m=page.locator('#metrics')
  await expect(m).toHaveAttribute('data-jim-model','fallback',{timeout:20000})
  await expect(m).toHaveAttribute('data-hunter','jim')
  await boardHunter(page,'jim','driver')
  await expect(m).toHaveAttribute('data-seat','driver')
})

test('Jim mantém as texturas originais se a extração dos canais falhar',async({page})=>{
  test.setTimeout(60000)
  await page.addInitScript(()=>{
    const original=CanvasRenderingContext2D.prototype.getImageData
    CanvasRenderingContext2D.prototype.getImageData=function(...args:Parameters<typeof original>){
      if(this.canvas.width===2048 && this.canvas.height===2048)throw new Error('Extração indisponível')
      return original.apply(this,args)
    }
  })
  await page.goto('./?jogar=1')
  const m=page.locator('#metrics')
  await expect(m).toHaveAttribute('data-jim-model','ready',{timeout:45000})
  await expect(m).toHaveAttribute('data-jim-orm-format','rgba8')
  await expect(m).toHaveAttribute('data-jim-texture-bytes','67108860')
})
