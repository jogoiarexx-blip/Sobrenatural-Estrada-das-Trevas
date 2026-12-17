import {Box3,BoxGeometry,InstancedMesh,Mesh,Scene} from 'three'
import {fixtureMesh} from '../../src/world/blackwood/fixture-geometry'
import {createInteriorView} from '../../src/world/blackwood/interior-view'
import {createStalkerView} from '../../src/mine/stalker-view'
import {expect,test} from 'vitest'
import {localPath} from '../../src/ai/local-navigation'
import {hunterRadius} from '../../src/characters/exploration'
import {controlAt,controls} from '../../src/mine/depths'
import {inBeam,Pursuit} from '../../src/mine/pursuit'
import {applyCampaign,decodeCampaign,encodeCampaign,newCampaign} from '../../src/missions/campaign'
import type {Campaign} from '../../src/missions/campaign'
import {parseInterior} from '../../src/world/blackwood/interior-data'
import {ravenFallsPlaces} from '../../src/world/region/places'
import {clearPath,isGroundFree,moveOnGround} from '../../src/world/training-ground'
import data from '../../public/assets/world/raven-falls/galeria-interior.json'

const room=parseInterior(data,ravenFallsPlaces.find(p=>p.id==='galeria')!)
const {ground}=room
const left={x:-2.9,z:-29},right={x:2.9,z:-29},main={x:0,z:-10.6}
const torch={on:true,yaw:0,pitch:0}
const dark={...torch,on:false}
function use(s:Campaign,bit:number,position=bit===1?left:bit===2?right:main) {
  return applyCampaign(s,{type:'circuit',room:'galeria',position,bit})
}
test('galeria preserva salão, circulação da equipe, passagens e barreiras de câmera',()=>{
  expect(room.doorways[0]!.spawn).toEqual({x:-2.6,z:7.35})
  for (const x of [-2.9,2.9]) {
    for (let z=-4;z>=-36;z-=.25) expect(isGroundFree({x,z},hunterRadius,ground)).toBe(true)
    for (const z of [-11.5,-35]) expect(clearPath({x,z},{x:-x,z},ground)).toBe(true)
    expect(localPath({x,z:-5},{x,z:-35},ground).length).toBeGreaterThan(0)
    const p={x,z:-21}
    moveOnGround(p,{x:-2*x,z:0},hunterRadius,undefined,ground)
    expect(Math.abs(p.x)).toBeCloseTo(1.46)
  }
  expect(clearPath(left,right,{...ground,obstacles:room.cameraWalls})).toBe(false)
  expect(clearPath(main,{x:0,z:-8},ground)).toBe(false)
  expect(localPath(left,right,ground).length).toBeGreaterThan(1)
})
test('chave geral exige as duas alavancas, valida posição e preserva os registros existentes',()=>{
  const initial:Campaign={...newCampaign(1050),echo:7,gallery:'resolved'}
  expect(use(initial,4)).toBe(initial)
  expect(use(initial,1,right)).toBe(initial)
  for(const x of [-5.1,-4.1]) {
    expect(use(initial,1,{x,z:-29})).toBe(initial)
    expect(isGroundFree({x,z:-29},hunterRadius,ground)).toBe(false)
  }
  expect(applyCampaign(initial,{type:'circuit',room:'estacao',position:left,bit:1})).toBe(initial)
  expect(decodeCampaign(encodeCampaign(initial))).toEqual(initial)
  for (const order of [[1,2],[2,1]] as const) {
    const a=use(initial,order[0])
    expect(use(a,order[0])).toBe(a)
    expect(use(a,4)).toBe(a)
    const b=use(decodeCampaign(encodeCampaign(a))!,order[1])
    expect(b.circuit).toBe(3)
    expect(controlAt({x:0,z:-8},3)).toBeUndefined()
    const done=use(b,4)
    expect(done).toEqual({...initial,circuit:7})
    expect(use(done,4)).toBe(done)
    const save=encodeCampaign(done)
    expect(decodeCampaign(save)).toEqual(done)
    expect(decodeCampaign({...save,circuit:3})).toBeUndefined()
    expect(decodeCampaign({...save,circuitHash:undefined})).toBeUndefined()
    expect(controls.every(c=>!controlAt(c,7))).toBe(true)
  }
})
test('feixe reage à direção, altura, distância e rocha central',()=>{
  const p={x:-2.85,z:-13}
  expect(inBeam(p,torch,left,ground)).toBe(false)
  expect(inBeam(p,torch,{x:p.x,z:-21},ground)).toBe(true)
  expect(inBeam(p,{...torch,pitch:.74},{x:p.x,z:-21},ground)).toBe(false)
  expect(inBeam(p,{...torch,yaw:Math.PI},{x:p.x,z:-21},ground)).toBe(false)
  expect(inBeam(left,{...torch,yaw:-Math.PI/2},right,ground)).toBe(false)
})
test('a Sombra persegue sem luz, interrompe o ataque no feixe e retorna após sete segundos',()=>{
  const a=new Pursuit('sombra'),hunter={position:{x:-2.85,z:-13},speed:0,quiet:false}
  const step=(beam=dark)=>a.step(1/30,hunter,beam,ground,0)
  step()
  expect(a.state).toBe('chasing')
  for(let i=0;i<24;i++) step(torch)
  expect(a.state).toBe('held')
  step()
  expect(a.exposure).toBe(0)
  for(let i=0;i<26;i++) step(torch)
  expect(a.state).toBe('faded')
  for(let i=0;i<208;i++) step()
  expect(a.state).toBe('faded')
  for(let i=0;i<5;i++) step()
  expect(a.state).not.toBe('faded')
})
test('o Cego ignora a luz e os passos agachados, investe ao ouvir corrida e só ataca após aviso',()=>{
  const a=new Pursuit('cego'), hunter={position:{x:2.85,z:-14},speed:3.65,quiet:false}
  const step=()=>a.step(1/30,hunter,torch,ground,0)
  step()
  expect(a.state).toBe('waiting')
  hunter.speed=6.2
  hunter.quiet=true
  step()
  expect(a.state).toBe('waiting')
  hunter.quiet=false
  step()
  expect(a.state).toBe('chasing')
  let warnings=0,hit=0
  for(let i=0;i<110;i++){
    hit+=step()
    if(a.state==='warning') warnings++
    expect(isGroundFree(a.point,.33,ground)).toBe(true)
  }
  expect(warnings).toBeGreaterThan(10)
  expect(hit).toBe(14)
  expect(a.step(.1,hunter,dark,ground,7)).toBe(0)
  expect(a.state).toBe('faded')
})
test('o Cego segue o último ruído e perde a pista se o jogador muda de lado em silêncio',()=>{
  const a=new Pursuit('cego'),hunter={position:{x:2,z:-14},speed:6,quiet:false}
  a.step(1/30,hunter,dark,ground,0)
  hunter.position.x=3.8
  hunter.quiet=true
  for(let i=0;i<65;i++) expect(a.step(1/30,hunter,dark,ground,0)).toBe(0)
  expect(a.point.x).toBeLessThan(2.3)
  expect(a.state).toBe('waiting')
})

test('galeria e criaturas usam três lotes leves e não reenviam poses imóveis',()=>{
  const box=new BoxGeometry(), scene=new Scene()
  const interior=createInteriorView(box,room)
  const foes=[new Pursuit('sombra'),new Pursuit('cego')]
  const view=createStalkerView(scene,box,foes)
  view.render(0,false)
  const batches=[...interior.root.children,...scene.children]
  expect(batches).toHaveLength(3)
  let instances=0,geometryBytes=0
  for (const batch of batches) {
    if (!(batch instanceof Mesh)) throw Error('Lote inválido')
    if (batch instanceof InstancedMesh) {
      expect(batch.geometry).toBe(box)
      expect(batch.count).toBeLessThanOrEqual(batch.instanceMatrix.count)
      instances+=batch.instanceMatrix.array.byteLength+batch.instanceColor!.array.byteLength
    } else {
      geometryBytes+=batch.geometry.index.array.byteLength
      for (const name in batch.geometry.attributes) geometryBytes+=batch.geometry.attributes[name].array.byteLength
    }
  }
  expect(instances).toBeLessThan(12*1024)
  expect(geometryBytes+instances).toBeLessThan(244*1024)
  const actors=scene.children[0] as InstancedMesh
  const version=actors.instanceMatrix.version
  view.render(0,false)
  expect(actors.instanceMatrix.version).toBe(version)
  view.render(7,false)
  expect(actors.count).toBe(3)
  view.dispose()
  expect(scene.children).toHaveLength(0)
  interior.dispose()
  box.dispose()
})

test('a malha compacta preserva limites, cores e escala da textura até o fundo',()=>{
  const box=new BoxGeometry()
  const parts=[
    {x:2.8,y:1.375,z:-38.65,w:1.46,h:.19,d:.14,tint:0x62554c},
    {x:0,y:0,z:-15,w:10,h:.1,d:48,tint:0x343c43},
  ]
  const full=fixtureMesh(box,parts)
  const packed=fixtureMesh(box,parts,undefined,-15)
  const original=new Box3().setFromObject(full),bounds=new Box3().setFromObject(packed)
  expect(bounds.min.distanceTo(original.min)).toBeLessThan(.001)
  expect(bounds.max.distanceTo(original.max)).toBeLessThan(.001)
  for (const name of ['color','uv','plaster']) {
    const a=full.geometry.getAttribute(name),b=packed.geometry.getAttribute(name)
    for(let i=0;i<a.count;i++) for(let c=0;c<a.itemSize;c++)
      expect(Math.abs(a.getComponent(i,c)-(name==='uv'?(c===0?b.getX(i):b.getY(i)):b.getComponent(i,c))))
        .toBeLessThan(name==='uv'?.005:.00002)
  }
  for(const mesh of [full,packed]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  box.dispose()
})
