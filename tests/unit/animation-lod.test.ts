import { expect,it } from 'vitest'
import { companionAnimation } from '../../src/characters/animation-lod'

it('limita atualizações distantes e conserva o tempo acumulado',()=>{
  for (const [distance,max] of [[4,60],[20,16],[32,9]] as const) {
    const anim=companionAnimation()
    let calls=0,total=0
    for(let i=0;i<60;i++) {
      const dt=anim.step(1/60,distance,false)
      if(dt!==undefined){calls++;total+=dt}
    }
    expect(calls).toBeLessThanOrEqual(max)
    expect(total).toBeGreaterThan(.86)
    expect(total).toBeLessThanOrEqual(1.00001)
  }
})

it('aplica combate e retorno à locomoção imediatamente, sem acumular tempo invisível',()=>{
  const anim=companionAnimation()
  expect(anim.step(.016,35,false)).toBe(.016)
  expect(anim.step(.016,35,false)).toBeUndefined()
  expect(anim.step(.016,35,true)).toBe(.032)
  expect(anim.step(.016,35,false)).toBe(.016)
  expect(anim.step(1,50,false)).toBeUndefined()
  expect(anim.step(.016,35,false)).toBe(.016)
  anim.reset()
  expect(anim.step(.016,35,false)).toBe(.016)
})
