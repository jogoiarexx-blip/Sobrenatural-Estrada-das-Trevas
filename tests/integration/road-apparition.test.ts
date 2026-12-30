import { expect, test } from 'vitest'
import world from '../../public/assets/world/blackwood/region.json'
import { createRegionalLayout } from '../../src/world/region/layout'
import { clearPath, isGroundFree } from '../../src/world/training-ground'

test('os dois acostamentos deixam espaço para a passageira e linha de visão da pista',()=>{
  const {ground} = createRegionalLayout(world.sectors)
  for (const center of [-360,-570,-1048]) for (const x of [-5.7,5.7]) {
    for (let z=center-4;z<=center+4;z++) {
      expect(isGroundFree({x,z},.45,ground),x+','+z).toBe(true)
      for (const direction of [-1,1]) expect(clearPath({x:0,z:z+direction*35},{x,z},ground),x+','+z).toBe(true)
    }
  }
})
