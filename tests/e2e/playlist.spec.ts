import { test, expect } from '@playwright/test'
import { boardHunter } from '../fixtures/driver'
import { newCampaign } from '../../src/missions/campaign'
import { seedCampaign } from '../fixtures/campaign-save'

test('Rota 17 • quatro músicas sob demanda, controle de faixa, pausa e saída', async ({page}) => {
  test.setTimeout(110000)
  const requests:string[]=[]
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',r=>{ if (r.url().includes('/Radio/')) requests.push(decodeURIComponent(r.url())) })
  await seedCampaign(page,newCampaign(1050))
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true',{timeout:20000})
  await boardHunter(page,'jim','driver')
  const panel=page.locator('#radio-player')
  const media=page.locator('#radio-audio')
  const key=(code:string)=>page.keyboard.press(code)
  const paused=()=>media.evaluate((el:HTMLAudioElement)=>el.paused)
  await key('KeyC')
  await expect(panel).toBeHidden()
  expect(requests).toEqual([])
  await key('KeyC')
  await expect(panel).toBeVisible()
  const aac=await media.evaluate((el:HTMLAudioElement)=>el.canPlayType('audio/aac'))
  if (!aac) {
    await expect(panel).toHaveAttribute('data-state','instrumental',{timeout:12000})
    await expect(panel).toContainText('Faróis na neblina')
    return
  }
  async function playing(song:string) {
    await expect(panel.locator('strong')).toHaveText(song)
    await expect(panel).toHaveAttribute('data-state','playing',{timeout:15000})
    await expect.poll(()=>media.evaluate((el:HTMLAudioElement)=>!el.paused && el.currentTime>.15)).toBe(true)
    expect(requests.some(url=>url.includes(song))).toBe(true)
  }
  await playing('Back In Black')
  expect(new Set(requests).size).toBe(1)
  if (process.env.QA_FM) await page.screenshot({path:process.env.QA_FM+'/playlist.png'})
  await key(']')
  await playing('Thunderstruck')
  await page.locator('#radio-next').click()
  await playing('Carrie')
  await key(']')
  await playing('Carry On Wayward Son')
  expect(new Set(requests).size).toBe(4)
  await page.locator('#pause').click()
  await expect.poll(paused).toBe(true)
  const position=await media.evaluate((el:HTMLAudioElement)=>el.currentTime)
  await page.getByRole('button',{name:'Retomar jogo'}).click()
  await playing('Carry On Wayward Son')
  await expect.poll(()=>media.evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThan(position)
  await key(']')
  await playing('Back In Black')
  await page.locator('#radio-prev').click()
  await playing('Carry On Wayward Son')
  await key('KeyC')
  await expect(panel).toBeHidden()
  await expect.poll(paused).toBe(true)
  await expect(page.locator('#car-radio')).toContainText('107,9')
  expect(errors).toEqual([])
})
