import {expect,it} from 'vitest'
import {Scene,BoxGeometry} from 'three'
import {applyCampaign,decodeCampaign,encodeCampaign,newCampaign} from '../../src/missions/campaign'
import {epitaphSteps} from '../../src/missions/epitaph'
import {createStrikeView} from '../../src/combat/strike-view'
import {prison} from '../../src/world/region/places'
import {loadInterior} from '../../src/world/blackwood/interior-data'
import {isGroundFree} from '../../src/world/training-ground'

it('preserva o caso entre visitas, exige o local e entrega um único kit',()=>{
  let state = newCampaign(1050)
  const kits = state.economy.bag.medkit
  for(const [stage,point] of epitaphSteps.entries()){
    const action = {type:'epitaph' as const,stage,room:point.room,point}
    expect(applyCampaign(state,{...action,point:{x:0,z:0}})).toBe(state)
    expect(applyCampaign(state,{...action,room:'bar'})).toBe(state)
    state = decodeCampaign(encodeCampaign(applyCampaign(state,action)))!
    expect(state.epitaph).toBe(stage+1)
    expect(applyCampaign(state,action)).toBe(state)
  }
  expect(state.economy.bag.medkit).toBe(kits+1)
  expect(decodeCampaign({...encodeCampaign(state),epitaph:1})).toBeUndefined()
})
it('mantém livres o corredor do arquivo e as dezesseis entradas de cela',async()=>{
  const room = await loadInterior(prison,new AbortController().signal)
  for(let z=-21.5;z<=23.5;z+=.25) expect(isGroundFree({x:0,z},.45,room.ground)).toBe(true)
  for(const side of [-1,1]) for(let row=0;row<8;row++)
    for(let i=0;i<=12;i++) expect(isGroundFree({x:side*i,z:15.2-row*4},.45,room.ground)).toBe(true)
})
it('prepara o lote antes do primeiro disparo, limita efeitos e respeita movimento reduzido',()=>{
  const scene=new Scene(),box=new BoxGeometry(),fx=createStrikeView(scene,box)
  const batch=scene.getObjectByName('combat-sparks')!
  expect(batch.visible).toBe(false)
  for(let i=0;i<50;i++) fx.emit({x:0,z:0},0,'pulse',{x:0,z:-5})
  fx.update(.1,false)
  expect(batch.visible).toBe(true)
  expect(scene.children.length).toBe(1)
  fx.update(.1,true)
  expect(batch.visible).toBe(false)
  fx.update(.1,false)
  expect(batch.visible).toBe(false)
  fx.dispose();box.dispose()
  expect(scene.children.length).toBe(0)
})
