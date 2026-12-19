import { expect, it } from 'vitest'
import world from '../../public/assets/world/blackwood/region.json'
import { createRegionalLayout } from '../../src/world/region/layout'
import { RegionalGps, planRoute } from '../../src/world/region/gps'
import { bunker } from '../../src/world/region/places'
import { ridgeSegments, ridgeNodes, serviceBays, spanX } from '../../src/world/region/highlands'
import { roadNodes } from '../../src/world/region/roads'
import { fitsInTrainingArea } from '../../src/vehicles/car-footprint'
import { isGroundFree } from '../../src/world/training-ground'

const {ground}=createRegionalLayout(world.sectors)

it('oferece ida e volta pela serra e mantém a preferência no recálculo',()=>{
  for(const [from,to] of [['blackwood','raven-falls'],['raven-falls','blackwood']] as const){
    const path=planRoute(roadNodes[from],to,false,true).map(p=>p.name)
    expect(path).toContain(roadNodes.spanSouth.name)
    expect(path).toContain(roadNodes.lakeEast.name)
    expect(path).not.toContain(roadNodes.bridge.name)
  }
  const gps=new RegionalGps()
  gps.select('raven-falls',false,roadNodes.north,true)
  gps.update(roadNodes.groveNorth,2)
  expect(gps.remaining.map(p=>p.name)).toContain(roadNodes.ridgeBend.name)
  expect(gps.ridge).toBe(true)
})

it('permite duas faixas pela serra, conversões nos pátios e travessia só sobre as pontes',()=>{
  for(const {from,to} of ridgeSegments){
    const a=ridgeNodes[from],b=ridgeNodes[to]
    const yaw=Math.atan2(a.x-b.x,a.z-b.z)
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z))
    for(let step=0;step<=n;step++) for(const side of [-2.25,2.25]){
      const x=a.x+(b.x-a.x)*step/n+side*Math.cos(yaw)
      const z=a.z+(b.z-a.z)*step/n-side*Math.sin(yaw)
      expect(fitsInTrainingArea({x,z,yaw},ground),from+' a '+to+' em '+x+','+z).toBe(true)
    }
  }
  for(const point of [roadNodes.pineVillage,roadNodes.waterVillage,roadNodes.foundry,roadNodes.bunker]){
    for(let i=0;i<16;i++)expect(fitsInTrainingArea({...point,yaw:i*Math.PI/8},ground)).toBe(true)
  }
  for(const {pump} of serviceBays) expect(isGroundFree({x:pump.minX,z:pump.minZ},.3,ground)).toBe(false)
  expect(fitsInTrainingArea({x:spanX+12,z:-1278,yaw:0},ground)).toBe(false)
  expect(fitsInTrainingArea({x:spanX,z:-1278,yaw:0},ground)).toBe(true)
})

it('o bunker fica depois do posto, no final do ramal e com acesso à porta',()=>{
  const route=planRoute(roadNodes.north,'bunker')
  expect(route.map(p=>p.name)).toContain(roadNodes.blackwood.name)
  expect(route.at(-2)?.name).toBe(roadNodes.bunkerIn.name)
  expect(route.at(-1)?.x).toBe(bunker.doors[0]!.outside.x)
  expect(roadNodes.bunker.z).toBeLessThan(-400)
  for(let z=roadNodes.bunker.z;z>bunker.doors[0]!.outside.z;z-=.3)
    expect(isGroundFree({x:roadNodes.bunker.x,z},.45,ground)).toBe(true)
  expect(isGroundFree({x:-20,z:-40.7},.45,ground)).toBe(true)
})
