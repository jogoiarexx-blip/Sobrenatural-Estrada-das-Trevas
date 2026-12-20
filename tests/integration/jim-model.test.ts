import { meleeImpact, meleeTime } from '../../src/combat/maneuvers'
import { readFileSync } from 'node:fs'
import { Box3, Group, MeshStandardMaterial, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { createHunterViews } from '../../src/characters/hunter-view'
import { bindJim } from '../../src/characters/jim-model'
import { places, column } from '../../src/vehicles/cabin'
import { seatOrder } from '../../src/vehicles/training-car'
import type { CombatPose } from '../../src/combat/combat-clips'

async function setup(){
  const file=(path:string)=>Uint8Array.from(readFileSync(new URL('../../public/assets/jim/'+path,import.meta.url))).buffer
  const gltf=await new GLTFLoader().parseAsync(file('jim.glb'),'')
  const hunters=createHunterViews()
  const jim=hunters.views.get('jim')!
  const group=(name:string)=>jim.root.getObjectByName(name) as Group
  const pair=(name:string)=>[group(name+'-left'),group(name+'-right')]
  const weapon=group('arm-right').children.find(c=>c instanceof Group)!
  const driver={gait:jim.gait,gaitPhase:jim.gaitPhase,root:jim.root,head:group('head'),spine:group('spine'),arms:pair('arm'),
    legs:pair('leg'),knees:pair('knee'),weapon,extension:weapon.children[0] as Group}
  const material=new MeshStandardMaterial()
  const model=bindJim(driver,gltf,material,new Uint16Array(file('far.bin')))
  const pose=(speed:number,frames:number,action?:CombatPose,crouch=false,pitch=0,side=0,advance=1)=>{
    for(let i=0;i<frames;i++){
      jim.animate(speed,1/60,action,crouch,pitch,side,advance)
      model.animate(speed,1/60,action,Number(crouch),pitch,false)
    }
    jim.root.updateMatrixWorld(true)
  }
  return {model,material,pose,jim,dispose(){model.dispose();hunters.dispose()}}
}

test('Jim mantém os 10 mil triângulos próximos, alterna índices à distância e libera o rig',async()=>{
  const {model,material,dispose}=await setup()
  const {mesh}=model
  expect(mesh.skeleton.bones).toHaveLength(24)
  const geo=mesh.geometry
  expect(geo.attributes.position!.count).toBe(7521)
  expect(geo.drawRange.count).toBe(30000)
  model.detail(30)
  expect(geo.drawRange).toEqual({start:30000,count:3996*3})
  model.detail(23)
  expect(geo.drawRange.start).toBe(30000)
  model.detail(18)
  expect(geo.drawRange).toEqual({start:0,count:30000})
  let released=0
  for(const asset of [geo,material])asset.addEventListener('dispose',()=>{released++})
  dispose()
  expect(released).toBe(2)
  expect(model.figure.parent).toBeNull()
})

test('a corrida move o esqueleto sem arrastar o jogador e a mira acompanha o eixo vertical',async()=>{
  const {model,pose,jim,dispose}=await setup()
  const bone=(name:string)=>model.mesh.skeleton.getBoneByName(name)!.getWorldPosition(new Vector3())
  jim.root.position.set(16,.065,-1400)
  jim.root.rotation.y=1.1
  const start=jim.root.position.clone()
  pose(0,12)
  const idle=bone('Head').y
  expect(new Box3().setFromObject(model.mesh,true).min.y).toBeCloseTo(0,1)
  pose(6.2,35)
  const boot=bone('LeftFoot')
  pose(6.2,13)
  expect(model.action).toBe('run')
  expect(boot.distanceTo(bone('LeftFoot'))).toBeGreaterThan(.2)
  expect(jim.root.position).toEqual(start)
  const aim={clip:'aim',progress:0,weapon:'pulse'} as const
  pose(0,45,aim,false,.85)
  const hand=bone('RightHand')
  pose(0,30,aim,false,-.8)
  expect(hand.y-bone('RightHand').y).toBeGreaterThan(.47)
  pose(0,40,undefined,true)
  expect(bone('Head').y).toBeLessThan(idle-.1)
  expect(new Box3().setFromObject(model.mesh,true).min.y).toBeCloseTo(0,1)
  pose(0,80)
  expect(model.action).toBe('foot')
  expect(bone('Head').y).toBeCloseTo(idle,1)
  dispose()
})

test('vértices animados passam pelos quatro bancos e pelo giro do volante sem cruzar teto e portas',async()=>{
  const {model,dispose,jim}=await setup()
  const seat=new Group(),wheel=new Group(),vertex=new Vector3()
  wheel.position.set(column.x,column.y,column.z)
  wheel.rotation.x=column.tilt
  const heights=new Set<number>()
  for(const id of seatOrder){
    seat.position.set(places[id].x,0,places[id].z)
    for(const turn of id==='driver'?[-.52,0,.52]:[0]){
      wheel.rotation.z=turn
      model.sit(seat,id,wheel,false)
      seat.updateMatrixWorld(true)
      if(id==='driver')heights.add(model.mesh.skeleton.getBoneByName('RightHand')!.getWorldPosition(vertex).y)
      let gap=Infinity
      const bounds=new Box3()
      for(let i=0;i<model.mesh.geometry.attributes.position!.count;i++){
        model.mesh.getVertexPosition(i,vertex).applyMatrix4(model.mesh.matrixWorld)
        bounds.expandByPoint(vertex)
        const roof=vertex.z<=.776?1.418:1.41-(vertex.z-.776)*.69
        gap=Math.min(gap,roof-vertex.y)
      }
      expect(gap,id).toBeGreaterThan(.004)
      expect(bounds.min.y,id).toBeGreaterThan(.353)
      expect(bounds.min.z,id).toBeGreaterThan(-1.09)
      expect(bounds.max.z,id).toBeLessThan(.895)
      expect(Math.max(-bounds.min.x,bounds.max.x),id).toBeLessThan(.699)
    }
    model.sit(seat,id,wheel,true)
    expect(model.mesh.skeleton.getBoneByName('Head')!.scale.x).toBeLessThan(.01)
    model.leave()
    expect(model.figure.parent).toBe(jim.root)
    expect(model.mesh.skeleton.getBoneByName('Head')!.scale.x).toBe(1)
  }
  expect(heights.size).toBe(3)
  dispose()
})

test('Jim mantém o pé da frente ao passar de caminhada para corrida e volta',async()=>{
  const {model,pose,jim,dispose}=await setup()
  const foot=(side:string)=>model.mesh.skeleton.getBoneByName(side+'Foot')!.getWorldPosition(new Vector3()).z
  pose(3.65,15) // termina a saída do repouso antes de medir passadas completas
  for(const speed of [3.65,6.2,3.65]){
    const sides=new Set<number>()
    for(let frame=0;frame<50;frame++){
      pose(speed,1)
      const phase=jim.gaitPhase()*Math.PI*2
      if(Math.abs(Math.sin(phase))>.24)continue
      const sign=Math.sign(Math.cos(phase))
      sides.add(sign)
      expect((foot('Left')-foot('Right'))*sign).toBeGreaterThan(.32)
    }
    expect(sides.size).toBe(2)
  }
  dispose()
})

test('soltar a mira baixa a mão gradualmente e libera os braços para o próximo movimento',async()=>{
  const {model,pose,dispose}=await setup()
  const hand=()=>model.mesh.skeleton.getBoneByName('RightHand')!.getWorldPosition(new Vector3())
  pose(6.2,60)
  pose(0,25,{clip:'aim',progress:0,weapon:'pulse'})
  const held=hand()
  let previous=held
  for(let frame=0;frame<15;frame++){
    pose(0,1)
    const current=hand()
    expect(previous.distanceTo(current)).toBeLessThan(.13)
    previous=current
  }
  expect(held.y-previous.y).toBeGreaterThan(.35)
  dispose()
})

test('recarga mantém a empunhadura e retorna à mira alta ou baixa sem saltos',async()=>{
  const {model,pose,dispose}=await setup()
  const hand=()=>model.mesh.skeleton.getBoneByName('RightHand')!.getWorldPosition(new Vector3())
  for(const pitch of [-.9,.9]){
    const aim={clip:'aim',weapon:'scatter',progress:0} as const
    pose(0,40,aim,false,pitch)
    const start=hand()
    let previous=start
    for(let i=1;i<90;i++){
      pose(0,1,{clip:'reload',weapon:'scatter',aiming:true,progress:i/90},false,pitch)
      const current=hand()
      expect(model.mesh.morphTargetInfluences![0]).toBeGreaterThan(.9)
      expect(current.distanceTo(previous)).toBeLessThan(.08)
      if(i===45)expect(current.distanceTo(start)).toBeGreaterThan(.15)
      previous=current
    }
    pose(0,1,aim,false,pitch)
    expect(hand().distanceTo(previous)).toBeLessThan(.08)
    expect(hand().distanceTo(start)).toBeLessThan(.03)
  }
  dispose()
})

test('esquiva parte da pose da mira e o desembarque não restaura a arma anterior',async()=>{
  const {model,pose,dispose}=await setup()
  const hand=()=>model.mesh.skeleton.getBoneByName('RightHand')!.getWorldPosition(new Vector3())
  const aim={clip:'aim',weapon:'pulse',progress:0} as const
  pose(0,40,aim,false,.9)
  const start=hand()
  const gun=model.figure.children.find(child=>child.type==='Mesh')!
  expect(gun.visible).toBe(true)
  pose(0,1,{clip:'dodge',progress:1/18},false,.9)
  expect(gun.visible).toBe(false)
  expect(hand().distanceTo(start)).toBeLessThan(.1)
  for(let i=2;i<=18;i++)pose(0,1,{clip:'dodge',progress:i/18},false,.9)
  expect(hand().distanceTo(start)).toBeGreaterThan(.5)
  pose(0,40,aim)
  model.sit(new Group(),'driver',new Group(),false)
  model.leave()
  expect(gun.visible).toBe(false)
  dispose()
})

test('o punho direito atinge a extensão máxima no instante do dano e o esquerdo protege o rosto',async()=>{
  const {model,pose,jim,dispose}=await setup()
  const joint=(name:string)=>model.mesh.skeleton.getBoneByName(name)!.getWorldPosition(new Vector3())
  const origin=jim.root.position.clone()
  pose(0,45)
  const rest=joint('RightHand')
  const strike=(time:number)=>pose(0,1,{clip:'melee',progress:time/meleeTime})
  strike(0)
  strike(.09)
  const wind=joint('RightHand')
  strike(meleeImpact)
  const contact=joint('RightHand')
  expect(contact.z-wind.z).toBeGreaterThan(.45)
  expect(Math.abs(contact.x)).toBeLessThan(.15)
  expect(joint('LeftHand').y).toBeGreaterThan(rest.y+.25)
  strike(.30)
  expect(joint('RightHand').z).toBeLessThan(contact.z-.18)
  strike(meleeTime)
  expect(joint('RightHand').distanceTo(rest)).toBeLessThan(.08)
  expect(jim.root.position).toEqual(origin)
  dispose()
})

test('passos laterais mantêm os pés separados e alternam o apoio para os dois lados',async()=>{
  const {model,pose,dispose}=await setup()
  const foot=(s:string)=>model.mesh.skeleton.getBoneByName(s+'Foot')!.getWorldPosition(new Vector3())
  const aim={clip:'aim',progress:0,weapon:'pulse'} as const
  for(const side of [-1,1]){
    pose(2.04,40,aim,false,0,side,0)
    const heights=[]
    for(let i=0;i<80;i++){
      pose(2.04,1,aim,false,0,side,0)
      const left=foot('Left'),right=foot('Right')
      expect(left.x-right.x).toBeGreaterThan(.14)
      expect(left.x-right.x).toBeLessThan(.70)
      heights.push(left.y-right.y)
    }
    expect(Math.min(...heights)).toBeLessThan(-.035)
    expect(Math.max(...heights)).toBeGreaterThan(.035)
  }
  dispose()
})

test('agachamento reduz a altura sem oscilações excessivas e volta ao repouso',async()=>{
  const {model,pose,dispose}=await setup()
  const head=()=>model.mesh.skeleton.getBoneByName('Head')!.getWorldPosition(new Vector3()).y
  pose(0,60)
  const standing=head()
  pose(1.57,40,undefined,true)
  const heights=[]
  for(let i=0;i<100;i++){
    pose(1.57,1,undefined,true)
    heights.push(head())
  }
  expect(Math.max(...heights)).toBeLessThan(standing-.19)
  expect(Math.max(...heights)-Math.min(...heights)).toBeLessThan(.055)
  pose(0,60)
  expect(head()).toBeCloseTo(standing,1)
  dispose()
})

test('o modelo já nasce com os braços baixados antes do primeiro quadro',async()=>{
  const {model,dispose}=await setup()
  model.figure.updateMatrixWorld(true)
  const hand=model.mesh.skeleton.getBoneByName('RightHand')!.getWorldPosition(new Vector3())
  const shoulder=model.mesh.skeleton.getBoneByName('RightArm')!.getWorldPosition(new Vector3())
  expect(shoulder.y-hand.y).toBeGreaterThan(.35)
  dispose()
})
