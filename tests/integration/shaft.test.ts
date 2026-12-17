import {BoxGeometry, InstancedMesh, Mesh, Scene} from 'three'
import {expect,test,vi} from 'vitest'
import {applyCampaign,decodeCampaign,encodeCampaign,newCampaign} from '../../src/missions/campaign'
import type {Campaign} from '../../src/missions/campaign'
import {chains,freed,landing,miners,shaftTarget,Undertow,wet} from '../../src/mine/shaft'
import type {ShaftAction} from '../../src/mine/shaft'
import {createLift,createShaftView} from '../../src/mine/shaft-view'
import type {Point} from '../../src/world/training-ground'

const initial:Campaign={...newCampaign(1050),circuit:7,echo:7}
function apply(s:Campaign,event:ShaftAction['event'],position:Point,room='galeria') {
  return applyCampaign(s,{type:'shaft',event,position,room})
}
const restore=(s:Campaign)=>decodeCampaign(encodeCampaign(s))!
test('Poço Nove só com energia e no piso inferior. Recusa resgate e evacuação fora de ordem',()=>{
  const old=newCampaign(1050)
  expect(restore(old)).toEqual(old)
  expect(apply(old,'lara',miners[0])).toBe(old)
  expect(apply(initial,'lara',miners[0],'motel')).toBe(initial)
  expect(apply(initial,'lara',landing)).toBe(initial)
  expect(apply(initial,'escape',landing)).toBe(initial)
  expect(apply(initial,{chain:'west',origin:chains[0]},landing)).toBe(initial)
  expect(shaftTarget(chains[0])).toBeUndefined()
  expect(wet({x:0,z:-60})).toBe(true)
  expect(wet(miners[0])).toBe(false)
  expect(wet(landing)).toBe(false)
  expect(wet({x:0,z:-60},'drained')).toBe(false)
})
test('as duas ordens de resgate e de correntes persistem em todos os pontos de retomada',()=>{
  for (const a of miners) for(const first of chains) {
    const b=miners.find(m=>m!==a)!,second=chains.find(c=>c!==first)!
    let s=restore(apply(initial,a.id,a))
    expect(s.shaft).toBe(a.id)
    expect(apply(s,a.id,a)).toBe(s)
    expect(freed(s.shaft,b.id)).toBe(false)
    s=restore(apply(s,b.id,b))
    expect(s.shaft).toBe('pair')
    const stand=(c:Point)=>({x:c.x,z:c.z+1.15})
    const strike={chain:first.id,origin:stand(first)}
    expect(apply(s,strike,stand(first))).toBe(s)
    expect(apply(s,strike,first)).toBe(s)
    expect(apply(s,strike,{x:0,z:0})).toBe(s)
    expect(apply(s,{...strike,origin:second},landing)).toBe(s)
    s=restore(apply(s,strike,stand(second)))
    expect(s.shaft).toBe(first.id)
    expect(apply(s,strike,stand(second))).toBe(s)
    s=restore(apply(s,{chain:second.id,origin:stand(second)},stand(first)))
    expect(s.shaft).toBe('drained')
    expect(apply(s,'escape',first)).toBe(s)
    s=restore(apply(s,'escape',landing))
    expect(s).toEqual({...initial,shaft:'safe'})
    expect(apply(s,'escape',landing)).toBe(s)
    const raw=encodeCampaign(s)
    for(const changes of [{shaft:'pair'},{shaftHash:undefined},{circuit:undefined,circuitHash:undefined}])
      expect(decodeCampaign({...raw,...changes})).toBeUndefined()
  }
})
test('o Afogado mira a posição anterior, avisa, pune quem ficar e acelera após a primeira corrente',()=>{
  const boss=new Undertow(),p={x:0,z:-64}
  expect(boss.step(8,landing,'pair')).toBeUndefined()
  expect(boss.strike(chains[0],'lara')).toBe(false)
  expect(boss.step(3,p,'pair')).toBe('warning')
  p.x=4
  expect(boss.attack!.target.x).toBe(0)
  expect(boss.strike(chains[0],'pair')).toBe(false)
  expect(boss.step(2.31,p,'pair')).toBe('miss')
  boss.step(1.2,p,'pair')
  expect(boss.strike(chains[0],'pair')).toBe(true)
  expect(boss.step(2.9,chains[0],'pair')).toBeUndefined()
  expect(boss.step(.12,chains[0],'pair')).toBe('hurt')
  boss.step(1.2,p,'west')
  expect(boss.strike(chains[1],'west')).toBe(true)
  expect(boss.step(2.01,chains[0],'west')).toMatchObject({chain:'east'})
  expect(boss.step(20,p,'safe')).toBeUndefined()
})
test('poço respeita a capacidade dos lotes, retira a água e libera recursos próprios ao subir',()=>{
  const scene=new Scene(), box=new BoxGeometry(),shared=vi.fn()
  box.addEventListener('dispose',shared)
  const cage=createLift(scene,box)
  expect(cage.mesh.count).toBeLessThanOrEqual(cage.mesh.instanceMatrix.count)
  cage.dispose()
  const view=createShaftView(scene,box),boss=new Undertow()
  boss.strike(chains[0],'pair')
  view.render('pair',boss,1,[12.2,12.2],false)
  expect(scene.children).toHaveLength(3)
  let bytes=0
  for(const item of scene.children) {
    if (!(item instanceof Mesh)) throw Error('lote inválido')
    if (item instanceof InstancedMesh) {
      expect(item.count).toBeLessThanOrEqual(item.instanceMatrix.count)
      bytes+=item.instanceMatrix.array.byteLength+item.instanceColor!.array.byteLength
    } else {
      bytes+=item.geometry.index.array.byteLength
      for(const a of Object.keys(item.geometry.attributes)) bytes+=item.geometry.attributes[a].array.byteLength
    }
  }
  expect(bytes).toBeLessThan(256*1024)
  view.render('safe',new Undertow(),4,[12.2,12.2],true)
  expect(scene.children.filter(o=>o.visible)).toHaveLength(2)
  view.dispose()
  expect(scene.children).toHaveLength(0)
  expect(shared).not.toHaveBeenCalled()
  box.dispose()
})
