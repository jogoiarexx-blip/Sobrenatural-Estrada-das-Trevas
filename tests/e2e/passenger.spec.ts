import { test, expect, type Page } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { boardHunter } from '../fixtures/driver'

async function coastTo(page:Page,z:number) {
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(target=>Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ)<target,z+21,{timeout:65000})
  } finally { await page.keyboard.up('KeyW') }
  await expect(page.locator('#metrics')).toHaveAttribute('data-car-speed','0.00',{timeout:12000})
}

test('Rádio do sedã • notícias, música e carona da Rodovia 17 até a transmissão final',async ({page})=>{
  test.setTimeout(140000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  // If the media host is unavailable the original synth must still play.
  await page.route('**/Radio/*.aac',route=>route.abort())
  await page.addInitScript(()=>{
    const create=AudioContext.prototype.createOscillator
    let notes=0
    AudioContext.prototype.createOscillator=function(){
      document.documentElement.dataset.oscillators=String(++notes)
      return create.call(this)
    }
  })
  const metrics=page.locator('#metrics')
  const dial=page.locator('#car-radio')
  const action=page.locator('#passenger-action')
  const press=(key:string)=>page.keyboard.press(key)
  const shot=async (name:string)=>{if(process.env.QA_FM) await page.screenshot({path:process.env.QA_FM+'/'+name+'.png'})}
  await seedCampaign(page,newCampaign(1050))
  await page.goto('./?jogar=1')
  await expect(metrics).toHaveAttribute('data-ready','true')
  await expect(dial).toBeHidden()
  await boardHunter(page,'jim','driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Sam',{timeout:12000})
  await dial.click()
  await expect(page.locator('#radio-line')).toContainText('Aurora')
  await press('KeyC')
  await expect(dial).toContainText('98,3')
  await expect(page.locator('#radio-player')).toHaveAttribute('data-state','instrumental')
  const count=async()=>Number(await page.locator('html').getAttribute('data-oscillators'))
  const before=await count()
  await expect.poll(count).toBeGreaterThan(before+10)
  await press('KeyC')
  await expect(action).toHaveAttribute('data-primary','E')
  await shot('chamada')
  await press('KeyE')
  await expect(metrics).toHaveAttribute('data-passenger','waiting')
  await expect(metrics).toHaveAttribute('data-gps','motelIn')
  await coastTo(page,-120)
  await expect(action).toHaveText('Dar carona a Lídia')
  await shot('motel')
  await press('KeyE')
  await expect(metrics).toHaveAttribute('data-passenger','aboard')
  await expect(metrics).toHaveAttribute('data-gps','blackwood')
  await press('KeyC')
  await expect(dial).toContainText('OFF')
  await coastTo(page,-245)
  await expect(action).toBeHidden()
  await press('KeyC')
  await expect(action).toHaveText('Transmitir pela Aurora')
  const dash=await page.locator('#drive-hud').boundingBox()
  const exit=await page.locator('#vehicle-action').boundingBox()
  expect(exit!.x+exit!.width).toBeLessThan(dash!.x)
  await shot('posto')
  await action.click()
  await expect(metrics).toHaveAttribute('data-passenger','air')
  await expect(action).toBeHidden()
  await page.reload()
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  await expect(page.locator('.passenger-card')).toContainText('CONCLUÍDA')
  await expect(page.locator('.passenger-card')).toContainText('Outras famílias')
  await shot('fim')
  expect(errors).toEqual([])
})

test('A passageira da 17 • retoma a viagem e fala só com a irmã',async ({page})=>{
  test.setTimeout(140000)
  await page.setViewportSize({width:1024,height:640})
  await seedCampaign(page,{...newCampaign(1050),passenger:'aboard'})
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-passenger','aboard')
  await boardHunter(page,'jim','driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Sam',{timeout:12000})
  for (let i=0;i<3;i++) await page.keyboard.press('KeyC')
  await expect(page.locator('#car-radio')).toContainText('107,9')
  await coastTo(page,-245)
  await expect(page.locator('#passenger-action')).toHaveText('Chamar só a irmã')
  if(process.env.QA_FM) await page.screenshot({path:process.env.QA_FM+'/irma.png'})
  await page.keyboard.press('KeyE')
  await expect(metrics).toHaveAttribute('data-passenger','home')
  await page.reload()
  await expect(metrics).toHaveAttribute('data-passenger','home')
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  await expect(page.locator('.passenger-card')).toContainText('guardei sua chave')
})
