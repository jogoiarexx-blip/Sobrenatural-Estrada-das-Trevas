import { expect, test } from '@playwright/test'
test('pré-aquece materiais antes da partida e expõe métricas de recursos',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('./?jogar=1')
  const metrics=page.locator('#metrics')
  await expect(page.getByRole('status')).toHaveText('Blackwood pronta.',{timeout:25000})
  await expect(metrics).toHaveAttribute('data-shader-warmup',/^(ready|fallback)$/)
  await expect(metrics).toHaveAttribute('data-ready','true')
  await expect.poll(async()=>Number(await metrics.getAttribute('data-programs'))).toBeGreaterThan(0)
  await expect.poll(async()=>Number(await metrics.getAttribute('data-geometries'))).toBeGreaterThan(0)
  expect(Number(await metrics.getAttribute('data-shader-warmup-ms'))).toBeGreaterThanOrEqual(0)
  expect(errors).toEqual([])
})
