import { expect,test } from '@playwright/test'
import { seedCampaign } from '../fixtures/campaign-save'
import { applyCampaign,newCampaign } from '../../src/missions/campaign'
import { boardHunter } from '../fixtures/driver'

test.use({baseURL:'https://jogoiarexx-blip.github.io/Sobrenatural-Estrada-das-Trevas/'})

test('confere o manifesto público da Rodovia 17',async({request})=>{
  const response=await request.get('./pages-integrity.json')
  expect(response.ok()).toBeTruthy()
  expect((await response.json()).files['index.html']).toBe('0339345d12d862b24eae03a9c25c07715a7202614741c6e9f26898612bbeb3f9')
})

test('abertura • diário, bestiário, extras, som, modo estático e controles de vídeo',async({page})=>{
  test.setTimeout(100000)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  const state=applyCampaign(newCampaign(1050),{type:'fixed-settle',species:'fantasma'})
  await seedCampaign(page,state)
  await page.goto('./')
  const screen=page.locator('#road-screen')
  const launcher=page.locator('#launcher')
  await expect(launcher.locator('nav button')).toHaveCount(8)
  await expect(screen).toHaveAttribute('data-shot','frente',{timeout:20000})
  await expect(page.locator('#last-run')).toContainText('Ruído na Estrada')
  await expect(page.locator('#continue-game')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('#new-game')).toBeFocused()
  await page.locator('#title-journal').click()
  const book=page.locator('#road-book')
  await expect(book).toContainText('Motel Alvorada')
  await page.keyboard.press('Escape')
  await page.locator('#title-beasts').click()
  await expect(book).toContainText('Fantasma')
  await expect(book).not.toContainText('Wendigo')
  await page.keyboard.press('Escape')
  await page.locator('#title-extras').click()
  await book.getByText('Guia de campo').click()
  await expect(page.locator('#field-guide')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#road-sound')).toHaveAttribute('aria-pressed','true',{timeout:15000})
  const media=page.locator('#radio-audio')
  if(await media.evaluate((e:HTMLAudioElement)=>e.canPlayType('audio/aac'))){
    for(const name of ['Back In Black','Thunderstruck','Carrie','Carry On Wayward Son']){
      await expect(page.locator('#road-track')).toHaveText(name,{timeout:15000})
      await page.locator('#road-skip').click()
    }
  }else await expect(page.locator('#road-track')).toHaveText('Faróis na neblina')
  await page.locator('#launcher-settings').click()
  await page.locator('#menu-fps').selectOption('24')
  await page.locator('#static-road').check()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(screen).toHaveAttribute('data-frames','1',{timeout:15000})
  await page.waitForTimeout(900)
  await expect(screen).toHaveAttribute('data-frames','1')
  await expect(page.locator('#menu-fps')).toHaveValue('24')
  for(const [width,height] of [[320,640],[390,720],[844,390],[1366,768],[1920,1080]] as const){
    await page.setViewportSize({width,height})
    await expect.poll(()=>launcher.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
    const nav=await launcher.locator('nav').boundingBox()
    expect(nav!.y+nav!.height).toBeLessThanOrEqual(height)
  }
  await page.locator('#continue-game').click()
  await expect(screen.locator('canvas')).toHaveCount(0,{timeout:20000})
  await expect(page.locator('#viewport canvas')).toBeFocused({timeout:20000})
  await expect.poll(()=>media.evaluate((e:HTMLAudioElement)=>e.paused)).toBe(true)
  expect(errors).toEqual([])
})

test('continuar história repõe os ocupantes e o carro no ponto de retorno do perfil',async({page})=>{
  test.setTimeout(100000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await seedCampaign(page,newCampaign(1050))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:18000})
  await boardHunter(page,'jim','driver')
  await expect(metrics).toHaveAttribute('data-riders','jim,sam',{timeout:15000})
  await page.keyboard.down('KeyW')
  try {await expect.poll(async()=>Number(await metrics.getAttribute('data-car-z')),{timeout:12000}).toBeLessThan(-6)}
  finally {await page.keyboard.up('KeyW')}
  await expect(metrics).toHaveAttribute('data-car-speed','0.00',{timeout:12000})
  const z=await metrics.getAttribute('data-car-z')
  await page.locator('#pause').click()
  await page.locator('#pause-title-menu').click()
  await expect(page.locator('#last-run')).toContainText('Jim e Sam',{timeout:15000})
  await page.reload()
  await page.locator('#continue-game').click()
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:18000})
  await expect(metrics).toHaveAttribute('data-riders','jim,sam')
  await expect(metrics).toHaveAttribute('data-car-z',z!)
  await expect(metrics).toHaveAttribute('data-seat','driver')
})

test('abertura • navegação por controle, suspensão da aba e retomada sem outro canvas',async({page})=>{
  test.setTimeout(60000)
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{
      connected:true,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:document.body.dataset.pad===String(i)})),
    }]})
  })
  await page.goto('./')
  const screen=page.locator('#road-screen')
  await expect(screen).toHaveAttribute('data-shot','frente',{timeout:15000})
  const press=async(index:number)=>{
    await page.evaluate(i=>document.body.dataset.pad=String(i),index)
    await page.waitForTimeout(210)
    await page.evaluate(()=>delete document.body.dataset.pad)
    await page.waitForTimeout(180)
  }
  await press(13)
  await expect(page.locator('#title-journal')).toBeFocused()
  await press(0)
  await expect(page.locator('#road-book')).toBeVisible()
  await press(1)
  await expect(page.locator('#road-book')).toBeHidden()
  const visibility=(hidden:boolean)=>page.evaluate(h=>{
    Object.defineProperty(document,'hidden',{value:h,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await visibility(true)
  const before=await screen.getAttribute('data-frames')
  await page.waitForTimeout(800)
  expect(await screen.getAttribute('data-frames')).toBe(before)
  await visibility(false)
  await expect.poll(async()=>Number(await screen.getAttribute('data-frames'))).toBeGreaterThan(Number(before))
  await expect(screen.locator('canvas')).toHaveCount(1)
})
