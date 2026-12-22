import { expect, it } from 'vitest'
import { creatureMotion } from '../../src/hunts/locomotion'
import { HuntEncounter } from '../../src/hunts/encounter'
import { huntSites } from '../../src/hunts/catalog'
import { isGroundFree } from '../../src/world/training-ground'

it('sincroniza passadas à distância real, para ao bater e reinicia após reaparição',()=>{
  const start=creatureMotion(undefined,{x:0,z:0},0,0,2)
  const walk=creatureMotion(start,{x:.3,z:0},.1,0,2)
  expect(walk.phase).toBeCloseTo(.3*Math.PI)
  expect(walk.heading).toBeCloseTo(Math.PI/2)
  expect(walk.speed).toBeCloseTo(3)
  const stop=creatureMotion(walk,{x:.3,z:0},.2,0,2)
  expect(stop.speed).toBe(0)
  expect(stop.phase).toBe(walk.phase)
  const teleport=creatureMotion(stop,{x:10,z:0},.23,0,2)
  expect(teleport.phase).toBe(0)
  expect(teleport.speed).toBe(0)
})

it('contorna uma parede na perseguição sem atravessá-la',()=>{
  const base=huntSites.find(s=>s.species==='vampiro')!
  const site={...base,start:{x:0,z:0},device:{x:0,z:-4},spawns:[{x:0,z:-4},{x:10,z:-9}]}
  const ground={bounds:{minX:-32,maxX:32,minZ:-32,maxZ:32},obstacles:[{minX:-2,maxX:2,minZ:-1,maxZ:1}]}
  const hunt=new HuntEncounter(site,ground)
  hunt.prepared=true
  const actor=hunt.targets[0]!
  const point={x:0,z:6}
  let detour=false
  for(let i=0;i<240;i++){
    hunt.step(1/30,point,()=>{},undefined,1,false,false,20)
    expect(isGroundFree(actor,actor.radius,hunt.ground)).toBe(true)
    if(Math.abs(actor.x)>2.72) detour=true
  }
  expect(detour).toBe(true)
  expect(actor.z).toBeGreaterThan(2)
})

it('atualiza só quatro matrizes do lote existente e preserva a direção do aviso', async()=>{
  const { Scene, Texture, Group, InstancedMesh, Matrix4 }=await import('three')
  const { createSceneResources }=await import('../../src/world/scene-resources')
  const { createHuntView }=await import('../../src/hunts/view')
  const { preferences }=await import('../../src/ui/preferences')
  const scene=new Scene(), assets=createSceneResources(new Texture())
  const view=createHuntView(scene,assets)
  const site=huntSites.find(s=>s.species==='lobisomem')!
  const hunt=new HuntEncounter(site,{bounds:{minX:-100,maxX:100,minZ:-2000,maxZ:100},obstacles:[]})
  const actor=hunt.targets[0]!
  const root=scene.children.find(o=>o instanceof Group)!
  const features=root.children.find(o=>o instanceof InstancedMesh && o.count>20) as InstanceType<typeof InstancedMesh>
  const foot=new Matrix4()
  const reduced=preferences.reduced
  try {
    preferences.reduced=false
    view.update(0,actor,site,0,hunt)
    features.getMatrixAt(features.count-1,foot)
    const initial=foot.clone()
    actor.x+=.3
    hunt.elapsed=.1
    view.update(100,actor,site,0,hunt)
    features.getMatrixAt(features.count-1,foot)
    expect(foot.equals(initial)).toBe(false)
    expect(features.instanceMatrix.updateRanges).toEqual([{start:(features.count-4)*16,count:64}])
    hunt.transformed=true
    actor.behavior='warning'
    actor.aim.x=actor.x+4
    actor.aim.z=actor.z
    view.update(110,actor,site,0,hunt)
    expect(root.rotation.y).toBeCloseTo(Math.PI/2)
    preferences.reduced=true
    const version=features.instanceMatrix.version
    actor.behavior='watch'
    actor.x+=.3
    hunt.elapsed=.2
    view.update(200,actor,site,0,hunt)
    expect(features.instanceMatrix.version).toBe(version)
    actor.behavior='hidden'
    view.update(210,actor,site,0,hunt)
    expect(root.visible).toBe(false)
  } finally {
    preferences.reduced=reduced
    view.dispose()
    assets.dispose()
  }
})

it('mantém corpo e braços num lote, alterna LOD e não reenvia a pose parada',async()=>{
  const {Scene, Texture, InstancedMesh, Matrix4}=await import('three')
  const {createSceneResources}=await import('../../src/world/scene-resources')
  const {createHuntView}=await import('../../src/hunts/view')
  const scene=new Scene(), assets=createSceneResources(new Texture())
  const view=createHuntView(scene,assets)
  const site=huntSites.find(s=>s.species==='wendigo')!
  const hunt=new HuntEncounter(site,{bounds:{minX:-100,maxX:100,minZ:-2000,maxZ:100},obstacles:[]})
  const actor=hunt.targets[0]!
  const batch=scene.getObjectByName('creature-body-batch') as InstanceType<typeof InstancedMesh>
  try {
    actor.behavior='recover'
    view.update(0,actor,site,0,hunt)
    expect(batch.count).toBe(3)
    const arm=new Matrix4()
    batch.getMatrixAt(1,arm)
    const version=batch.instanceMatrix.version
    view.update(0,actor,site,0,hunt)
    expect(batch.instanceMatrix.version).toBe(version)
    view.update(0,{x:actor.x+20,z:actor.z},site,0,hunt)
    expect(batch.count).toBe(1)
    actor.behavior='warning'
    view.update(0,actor,site,0,hunt)
    expect(batch.count).toBe(3)
    const warning=new Matrix4()
    batch.getMatrixAt(1,warning)
    expect(warning.equals(arm)).toBe(false)
    let disposed=0
    batch.addEventListener('dispose',()=>disposed++)
    view.dispose()
    expect(disposed).toBe(1)
  } finally { assets.dispose() }
})
