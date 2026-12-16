import { expect, test } from '@playwright/test'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'
import { boardHunter } from '../fixtures/driver'

test('cabine • trio, passageira, troca de perspectiva, curva e desembarque', async ({page}) => {
  test.setTimeout(90000)
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  await seedCampaign(page,{...newCampaign(1050),passenger:'aboard'})
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  const key=(code:string)=>page.keyboard.press(code)
  const camera=page.locator('#cabin-view')
  const photo=async(name:string)=>{
    if (process.env.QA_CABIN) await page.screenshot({path:process.env.QA_CABIN+'/'+name+'.png'})
  }
  const look=async(code:string,ms:number)=>{
    await page.keyboard.down(code)
    await page.waitForTimeout(ms)
    await page.keyboard.up(code)
  }
  await expect(metrics).toHaveAttribute('data-ready','true',{timeout:20000})
  await expect(camera).toBeHidden()
  await page.locator('#team-menu summary').click()
  await page.getByRole('button',{name:'Trio',exact:true}).click()
  await boardHunter(page,'jim','driver')
  await expect(metrics).toHaveAttribute('data-riders','jim,sam,bob',{timeout:14000})
  await expect(metrics).toHaveAttribute('data-passenger','aboard')
  await expect(metrics).toHaveAttribute('data-passenger-seat','rearRight')
  await expect(metrics).toHaveAttribute('data-cabin','outside')
  await photo('rear')
  await key('KeyY')
  await expect(metrics).toHaveAttribute('data-cabin','driver')
  await expect(camera).toHaveAttribute('aria-pressed','true')
  await photo('driver')
  await look('Period',1300)
  await photo('right')
  await key('Home')
  await key('Digit2')
  await expect(metrics).toHaveAttribute('data-cabin','front')
  await photo('front')
  await key('Digit3')
  await expect(metrics).toHaveAttribute('data-cabin','rearLeft')
  await photo('back')
  await look('Period',1300)
  await photo('guest')
  await key('Digit1')
  await expect(metrics).toHaveAttribute('data-cabin','driver')
  await key('KeyC')
  await expect(page.locator('#car-radio')).toContainText('91,7')
  await page.keyboard.down('KeyW')
  try {
    await expect.poll(async()=>Number(await metrics.getAttribute('data-car-speed'))).toBeGreaterThan(2)
    await page.keyboard.down('KeyA')
    await page.waitForTimeout(180)
    await photo('turn')
  } finally {
    await page.keyboard.up('KeyA')
    await page.keyboard.up('KeyW')
  }
  await expect(metrics).toHaveAttribute('data-car-speed','0.00',{timeout:8000})
  await camera.click()
  await expect(metrics).toHaveAttribute('data-cabin','outside')
  if (process.env.QA_CABIN) {
    await look('Comma',850)
    await photo('side')
    await look('Comma',850)
    await photo('windshield')
  }
  await key('KeyY')
  await expect(metrics).toHaveAttribute('data-cabin','driver')
  await key('KeyF')
  await expect(metrics).toHaveAttribute('data-seat','foot')
  await expect(metrics).toHaveAttribute('data-cabin','outside')
  await expect(camera).toBeHidden()
  await expect(metrics).not.toHaveAttribute('data-riders',/jim/)
  await photo('exit')
  expect(errors).toEqual([])
})
