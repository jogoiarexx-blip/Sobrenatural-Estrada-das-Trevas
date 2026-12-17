import { expect,test } from 'vitest'
import { fieldTarget, focalDistance, negatives } from '../../src/hunts/field-camera'
import { huntSites } from '../../src/hunts/catalog'
import { generateContract } from '../../src/missions/director'
import type { GroundLayout } from '../../src/world/training-ground'

const ground:GroundLayout={bounds:{minX:-100,maxX:100,minZ:-1000,maxZ:50},obstacles:[]}
const car={x:0,z:0,yaw:0}
const site=huntSites.find(item=>item.species==='demonio')!
const point={x:11,z:-265}
test('limites da lente, foco, obstáculos, carro e registro único',()=>{
  expect(fieldTarget(site,0,point,ground,car)?.focus).toBe(4)
  expect(fieldTarget(site,1,point,ground,car)).toBeUndefined()
  expect(fieldTarget(site,2,point,ground,car)?.focus).toBe(4)
  expect(fieldTarget(site,0,{...point,x:6.99},ground,car)).toBeUndefined()
  expect(fieldTarget(site,0,{...point,x:7},ground,car)?.focus).toBe(8)
  expect(fieldTarget(site,0,{...point,x:14.1},ground,car)).toBeUndefined()
  expect(fieldTarget(site,0,point,ground,{x:13,z:-265,yaw:.8})).toBeUndefined()
  expect(fieldTarget(site,0,point,{...ground,obstacles:[{minX:12,maxX:13,minZ:-266,maxZ:-264}]},car)).toBeUndefined()
  expect(fieldTarget(huntSites[0]!,0,point,ground,car)).toBeUndefined()
  expect(focalDistance(3.11)).toBe(3)
  expect(focalDistance(3.13)).toBe(3.25)
})
test('cada contrato fotografa somente a fonte primária e exige a interpretação da espécie',()=>{
  const seen=new Set()
  for(let seed=0;seed<1000;seed++){
    const {site,anchor}=generateContract(seed,1)
    const sign=site.signs![0]
    const target=fieldTarget(site,4,{...sign.at,x:sign.at.x-3},ground,car)
    expect(target?.sign).toBe(sign)
    expect(negatives[anchor].answers[negatives[anchor].correct]).not.toBe('')
    seen.add(anchor)
  }
  expect(seen.size).toBe(5)
})
