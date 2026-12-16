import { expect, test } from '@playwright/test'
import { walkTo } from '../fixtures/walk'
import { boardHunter } from '../fixtures/driver'

test('dupla grava, Bob sintoniza e o trio se separa depois de salvar a prova', async ({page})=>{
  test.setTimeout(75_000)
  const errors:string[] = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const effects:string[] = []
    document.addEventListener('sound-effect',e=>effects.push((e as CustomEvent).detail.name))
    const native = AudioContext.prototype.createGain
    let peak = 0, measured = false
    AudioContext.prototype.createGain = function(){
      const node = native.call(this)
      if (!measured) {
        measured = true
        const analyser = this.createAnalyser()
        node.connect(analyser)
        const samples = new Float32Array(analyser.fftSize)
        window.setInterval(()=>{
          analyser.getFloatTimeDomainData(samples)
          for (const sample of samples) peak = Math.max(peak,Math.abs(sample))
        },20)
      }
      return node
    }
    Object.assign(window,{mix:()=>({peak,effects})})
  })
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  const panel = page.locator('#line-content')
  const press = (key:string)=>page.keyboard.press(key)
  const photo = async (name:string)=>{
    if (process.env.QA_CREW) await page.screenshot({path:process.env.QA_CREW+'/'+name+'.png'})
  }
  await expect(metrics).toHaveAttribute('data-ready','true')
  await expect(metrics).toHaveAttribute('data-crew','partners')
  await expect(page.locator('#team-hud [data-reserve=true]')).toContainText('Bob')
  await page.locator('canvas').focus()
  await press('KeyO')
  await expect(page.locator('#crew-cards button')).toHaveCount(3)
  await photo('picker')
  await page.locator('#crew-cards [data-id=sam]').click()
  await expect(metrics).toHaveAttribute('data-hunter','sam')
  await press('Digit1')
  await expect(metrics).toHaveAttribute('data-hunter','jim')
  await walkTo(page,'z',2)
  await walkTo(page,'x',6.45)
  await expect(page.locator('#signal-action')).toBeVisible()
  await expect.poll(async()=>Number(await metrics.getAttribute('data-sam-x'))).toBeGreaterThan(3)
  const x = await metrics.getAttribute('data-x')
  await photo('east')
  await press('KeyE')
  await panel.getByText('Ouvir novamente').click()
  await panel.getByText('Sam, grave o sinal').click()
  await expect(metrics).toHaveAttribute('data-signal','1')
  await press('Digit3')
  await expect(metrics).toHaveAttribute('data-crew','bob')
  await expect(metrics).toHaveAttribute('data-x','-6.30')
  await press('Digit1')
  await expect(metrics).toHaveAttribute('data-crew','partners')
  await expect(metrics).toHaveAttribute('data-x',x!)
  await expect(page.locator('#signal-action')).toBeHidden()
  // Trigger both commands in one frame, before the next periodic HUD update.
  await page.locator('canvas').evaluate(canvas=>{
    for (const code of ['Digit3','KeyE']) {
      canvas.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
      canvas.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
    }
  })
  await expect(page.locator('#line-dialog')).toBeVisible()
  await expect(panel).toContainText('Médio · Agudo · Grave')
  await photo('west')
  await panel.getByText('Médio · Agudo · Grave').click()
  await expect(page.locator('#line-result')).toContainText('Só chiado')
  await photo('decode')
  await panel.getByText('Agudo · Grave · Médio').click()
  await expect(metrics).toHaveAttribute('data-signal','2')
  await press('KeyE')
  await panel.getByText('Reunir o trio aqui').click()
  await expect(metrics).toHaveAttribute('data-crew','trio')
  await expect(page.locator('#team-hud [data-reserve=true]')).toHaveCount(0)
  await press('KeyE')
  await expect(panel).toContainText('Cruzar as três pistas')
  await panel.getByText('Cruzar as três pistas').click()
  await expect(metrics).toHaveAttribute('data-signal','3')
  await expect(metrics).toHaveAttribute('data-crew','partners')
  const mix = await page.evaluate(()=>(window as Window & typeof globalThis & {mix():{peak:number;effects:string[]}}).mix())
  expect(mix.peak).toBeGreaterThan(.001)
  expect(mix.effects).toEqual(expect.arrayContaining(['sam','jim','bob','error','tuning','success']))
  await page.reload()
  await page.locator('#season-open').click()
  await page.locator('#side-tab').click()
  await expect(page.locator('.signal-card')).toContainText('CONCLUÍDA')
  await expect(page.locator('.signal-card')).toContainText('A fita da mina')
  await photo('journal')
  expect(errors).toEqual([])
})

test('com volume zero, a troca funciona com legenda e sem saída Web Audio',async ({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('sobrenatural-preferencias',JSON.stringify({volume:0,voices:true}))
    window.AudioContext = class extends AudioContext {
      constructor() { super(); document.documentElement.dataset.sound = 'on' }
    }
  })
  await page.goto('./?jogar=1')
  await expect(page.locator('#metrics')).toHaveAttribute('data-ready','true')
  await page.locator('canvas').focus()
  await page.keyboard.press('Digit3')
  await expect(page.locator('#radio-line')).toBeVisible()
  await expect(page.locator('#radio-line')).toContainText('Bob')
  await expect(page.locator('html')).not.toHaveAttribute('data-sound','on')
})

test('Sam comenta a viagem, um morador orienta o GPS e Bob pode chamar o sedã vazio',async ({page})=>{
  test.setTimeout(85_000)
  await page.goto('./?jogar=1')
  const metrics = page.locator('#metrics')
  await expect(metrics).toHaveAttribute('data-ready','true')
  await boardHunter(page,'jim','driver')
  await expect(page.locator('#vehicle-occupancy')).toContainText('Dianteiro · Sam',{timeout:12_000})
  await page.keyboard.press('Digit3')
  await expect(metrics).toHaveAttribute('data-crew','partners')
  await page.keyboard.down('KeyW')
  try {
    await page.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#metrics')?.dataset.carZ)<-91)
  } finally { await page.keyboard.up('KeyW') }
  await expect(page.locator('#radio-line')).toContainText('Motel Alvorada')
  await expect.poll(async()=>Math.abs(Number(await metrics.getAttribute('data-car-speed'))),{timeout:7500}).toBeLessThanOrEqual(.35)
  await page.keyboard.press('KeyF')
  await expect(metrics).toHaveAttribute('data-seat','foot')
  await walkTo(page,'z',-123,true)
  await walkTo(page,'x',25,true)
  const talk = page.locator('#neighbor-action')
  await expect(talk).toBeVisible({timeout:20000})
  await talk.click()
  await expect(page.locator('#line-title')).toHaveText(/Vera|Eli/)
  await page.locator('#line-content').getByText('Marcar Posto Pinheiro').click()
  await expect(metrics).toHaveAttribute('data-gps','posto')
  await page.keyboard.press('Digit3')
  await expect(metrics).toHaveAttribute('data-crew','bob')
  await page.locator('#team-menu summary').click()
  await page.locator('#fetch-car').click()
  await expect.poll(async()=>Math.abs(Number(await metrics.getAttribute('data-car-z'))+10)).toBeLessThan(13)
  await page.keyboard.press('Digit2')
  await expect(metrics).toHaveAttribute('data-crew','partners')
  await expect.poll(async()=>Number(await metrics.getAttribute('data-z'))).toBeLessThan(-105)
})
