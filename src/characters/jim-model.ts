import {
  AnimationClip, AnimationMixer, Box3, Euler, Group, MeshStandardMaterial, Quaternion, SkinnedMesh,
  Sphere, SRGBColorSpace, Texture, Uint16BufferAttribute, Vector3,
} from 'three'
import type { Object3D, Material } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { createJimWeapon, handGrip, soleHeight } from './jim-details'
import { siteUrl } from '../data/manifests'
import type { CombatPose } from '../combat/combat-clips'
import { column, places } from '../vehicles/cabin'
import type { SeatId } from '../vehicles/training-car'

type Driver = {
  gaitPhase:()=>number
  root:Group; spine:Group; head:Group; legs:Group[]; knees:Group[]; arms:Group[]
  extension:Group
}

export async function loadJim(driver:Driver, signal:AbortSignal) {
  const textures:Texture[]=[]
  const get=async(path:string)=>{
    const response=await fetch(siteUrl('assets/jim/'+path),{signal})
    if(!response.ok)throw Error('Jim / '+path)
    return response
  }
  async function texture(name:string){
    const blob=await (await get(name+'.webp')).blob()
    const bitmap=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
    if(signal.aborted || bitmap.width!==2048 || bitmap.height!==2048){
      bitmap.close()
      throw Error('Jim / textura')
    }
    const map=new Texture(bitmap)
    map.flipY=false
    map.needsUpdate=true
    map.addEventListener('dispose',()=>bitmap.close())
    textures.push(map)
    return map
  }
  try {
    const [glb,far,color,normal,orm]=await Promise.all([
      get('jim.glb').then(r=>r.arrayBuffer()),
      get('far.bin').then(r=>r.arrayBuffer()).catch(()=>new ArrayBuffer(0)),
      texture('color'),texture('normal'),texture('orm'),
    ])
    const model=await new GLTFLoader().parseAsync(glb,'')
    signal.throwIfAborted()
    color.colorSpace=SRGBColorSpace
    const material=new MeshStandardMaterial({map:color,normalMap:normal,roughnessMap:orm,metalnessMap:orm,
      metalness:1,roughness:1})
    const jim=bindJim(driver,model,material,new Uint16Array(far))
    return {...jim,get action(){return jim.action},dispose(){
      jim.dispose()
      for(const map of textures)map.dispose()
    }}
  }catch(error){
    for(const map of textures)map.dispose()
    throw error
  }
}

export type JimModel=Awaited<ReturnType<typeof loadJim>>

export function bindJim(driver:Driver,model:GLTF,material:Material,far:Uint16Array) {
  const {scene,animations}=model
  const mesh=scene.getObjectByName('char1')
  const clip=animations.find(a=>a.name==='run')
  if(!(mesh instanceof SkinnedMesh)||!clip||Array.isArray(mesh.material))throw Error('Jim / rig')
  mesh.material.dispose()
  mesh.material=material
  mesh.name='jim-skin'
  // Skin coordinates are centimetres under the FBX armature. A fixed envelope
  // includes the outstretched hands, stride and seated poses without CPU skinning.
  mesh.boundingSphere=new Sphere(new Vector3(0,90,0),155)
  mesh.boundingBox=new Box3(new Vector3(-100,-35,-100),new Vector3(100,210,110))
  const geo=mesh.geometry
  const near=geo.index!.count
  const hasFar=far.length>0&&far.length%3===0&&far.every(i=>i<geo.attributes.position!.count)
  if(hasFar){
    const indices=new Uint16Array(near+far.length)
    indices.set(geo.index!.array)
    indices.set(far,near)
    geo.setIndex(new Uint16BufferAttribute(indices,1))
  }
  geo.setDrawRange(0,near)
  let distant=false
  const figure=new Group()
  figure.name='Jim'
  figure.add(scene)
  figure.updateMatrixWorld(true)
  const makeJoint=(name:string)=>{
    const bone=mesh.skeleton.getBoneByName(name)
    if(!bone)throw Error('Jim / '+name)
    const world=bone.getWorldQuaternion(new Quaternion())
    return {bone,world,inverse:bone.parent!.getWorldQuaternion(new Quaternion()).invert(),
      origin:bone.getWorldPosition(new Vector3()),bind:bone.quaternion.clone()}
  }
  const hips=makeJoint('Hips'),back=makeJoint('Spine02'),chest=makeJoint('Spine'),head=makeJoint('Head')
  const base=hips.bone.position.clone()
  const limbs=['Left','Right'].map((prefix,i)=>{
    const arm=makeJoint(prefix+'Arm'),elbow=makeJoint(prefix+'ForeArm'),hand=makeJoint(prefix+'Hand')
    const upper=elbow.origin.clone().sub(arm.origin),lower=hand.origin.clone().sub(elbow.origin)
    const a=upper.length(),b=lower.length()+.095
    return {arm,elbow,hand,upper:upper.normalize(),lower:lower.normalize(),a,b,s:i?-1:1,
      thigh:makeJoint(prefix+'UpLeg'),knee:makeJoint(prefix+'Leg'),foot:makeJoint(prefix+'Foot'),
      legMotion:driver.legs[1-i]!,kneeMotion:driver.knees[1-i]!,armMotion:driver.arms[1-i]!}
  })
  const upperBody=new Set<Object3D>()
  back.bone.traverse(bone=>upperBody.add(bone))
  upperBody.add(hips.bone)
  const releaseJoints=limbs.flatMap(l=>[l.arm,l.elbow,l.hand]).map(({bone})=>({bone,held:new Quaternion()}))
  let release=0
  const joints=mesh.skeleton.bones.map(bone=>({bone,upper:upperBody.has(bone),bind:bone.quaternion.clone(),sample:new Quaternion()}))
  // Discard exporter scale noise and stationary translation channels. Keep the
  // source pelvis bob and every joint rotation. World travel belongs to gameplay.
  const tracks=clip.tracks.filter(t=>t.name.endsWith('.quaternion')||t.name==='Hips.position')
  const start=tracks[0]!.times[0]!,duration=clip.duration-start
  const mixer=new AnimationMixer(scene)
  const run=mixer.clipAction(new AnimationClip('run',clip.duration,tracks)).play()
  const q=new Quaternion(),rot=new Euler(),sample=new Vector3()
  type Joint=typeof hips
  function bend(j:Joint,x:number,y=0,z=0) {
    q.setFromEuler(rot.set(x,y,z,'YXZ'))
    j.bone.quaternion.copy(j.inverse).multiply(q).multiply(j.world)
  }
  // Solve elbow and wrist in the model's bind axes. The pole is below and
  // outboard so neither steering nor an elevated aim flips an elbow inward.
  const from=new Vector3(),axis=new Vector3(),pole=new Vector3(),upper=new Vector3(),lower=new Vector3()
  const armQ=new Quaternion(),foreQ=new Quaternion(),target=new Vector3()
  function reach(l:typeof limbs[number],goal:Vector3) {
    const {arm,elbow,hand,a,b,s}=l
    arm.bone.getWorldPosition(from)
    figure.worldToLocal(from)
    axis.subVectors(goal,from)
    const d=Math.min(a+b-.0001,Math.max(b-a+.0001,axis.length()))
    axis.normalize()
    pole.set(.28*s,-1,-.22)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const along=(a*a+d*d-b*b)/(2*d)
    upper.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
    lower.copy(axis).multiplyScalar(d).sub(upper).normalize()
    armQ.setFromUnitVectors(l.upper,upper.normalize())
    foreQ.setFromUnitVectors(l.lower,lower)
    arm.bone.quaternion.copy(arm.inverse).multiply(armQ).multiply(arm.world)
    elbow.bone.quaternion.copy(elbow.inverse).multiply(armQ.invert()).multiply(foreQ).multiply(elbow.world)
    hand.bone.quaternion.copy(hand.bind)
  }
  const equipment=createJimWeapon()
  const {gun}=equipment
  const grip=handGrip(mesh),lowest=soleHeight(mesh)
  figure.add(gun)
  let sprint=0,clock=0,raised=0,seat:SeatId|undefined
  let idleShift=0,aimWeight=0
  const footScale=1.035
  function stand(){
    seat=undefined
    figure.position.set(0,-.058,0)
    figure.rotation.set(0,0,0)
    figure.scale.set(footScale/driver.root.scale.x,footScale,footScale)
    driver.root.add(figure)
    head.bone.scale.setScalar(1)
    for(const l of limbs)l.knee.bone.scale.setScalar(1)
  }
  function reset(){
    for(const j of joints)j.bone.quaternion.copy(j.bind)
    hips.bone.position.copy(base)
  }
  function animate(speed:number,dt:number,pose:CombatPose|undefined,crouch:number,pitch:number,quiet:boolean) {
    if(seat)stand()
    if(gun.visible&&!pose?.weapon){
      for(const j of releaseJoints)j.held.copy(j.bone.quaternion)
      release=1
    }
    if((pose&&pose.clip!=='dodge')||quiet)release=0
    clock+=dt
    raised+=(Number(!!pose?.weapon)-raised)*(1-Math.exp(-22*dt))
    const running=pose||crouch>.1?0:Math.min(1,Math.max(0,(speed-3.8)/1.65))
    sprint+=(running-sprint)*(1-Math.exp(-16*dt))
    if(sprint>.001){
      // Left boot reaches forward at phase 0 in walk and 1/4 in the GLB.
      // Never resume a stale sprint frame after stopping or changing pace.
      run.time=start+((driver.gaitPhase()+.25)%1)*duration
      mixer.update(0)
      for(const j of joints)j.sample.copy(j.bone.quaternion)
      sample.copy(hips.bone.position)
      // The imported sole clears the ground by ~2 cm even at contact.
      sample.y-=2
    }
    reset()
    const {spine}=driver
    const reloading=pose?.clip==='reload'
    const reload=reloading?Math.sin(pose.progress*Math.PI):0
    // Fold the weapon towards the chest, then return to the sight line.
    // A reload started without aiming keeps the low ready position.
    const aim=pose?.clip==='aim'||pose?.clip==='fire'||(reloading&&pose.aiming)
    const desired=aim?1:0
    aimWeight=reloading&&!quiet?desired+(aimWeight-desired)*Math.exp(-14*dt):desired
    const tracking=aimWeight*(1-reload*reload)
    const breathing=quiet?0:Math.sin(clock*2.65)
    const resting=quiet||pose?0:Math.max(0,1-speed)*(1-crouch)
    idleShift+=(resting-idleShift)*(1-Math.exp(-8*dt))
    const sway=quiet?0:idleShift*Math.sin(clock*1.32)
    hips.bone.position.x+=sway*1.1
    const duck=pose?.clip==='dodge'?Math.sin(pose.progress*Math.PI):0
    const step=spine.position.y-1+crouch*.087
    hips.bone.position.y+=100*step
    hips.bone.position.z-=crouch*8
    bend(back,(1-tracking)*spine.rotation.x*.7,spine.rotation.y+.024*sway,spine.rotation.z+.018*sway)
    bend(chest,(1-tracking)*(spine.rotation.x*.3+.012*breathing))
    bend(head,driver.head.rotation.x-pitch*.17*tracking,driver.head.rotation.y-.039*sway)
    gun.visible=!!pose?.weapon
    equipment.equip(driver.extension.visible)
    grip(gun.visible||pose?.clip==='melee'?.95:.24+sprint*.52)
    const recoil=pose?.clip==='fire'?.24*Math.max(0,1-Math.abs(pose.progress-.21)*4):0
    const elevation=tracking*pitch+(1-tracking)*(.45*reload-.21)+recoil-(1-raised)*1.04
    const y=1.47+step
    const z=-.056-crouch*.08
    const gripReach=.496-reload*.175-recoil*.26
    if(gun.visible) {
      gun.position.set(-.12,y+Math.sin(elevation)*gripReach-reload*.21,z+Math.cos(elevation)*gripReach)
      gun.rotation.set(-elevation,0,reload*.48)
    }
    for(const l of limbs) {
      const {s,legMotion:leg,kneeMotion:knee,armMotion:arm}=l
      const flex=knee.rotation.x*.93+duck*1.15
      bend(l.thigh,leg.rotation.x-duck*.65,0,leg.rotation.z-.012*sway)
      bend(l.knee,flex)
      bend(l.foot,-(leg.rotation.x+flex-duck*.65)*.82)
      if(gun.visible){
        if(s<0)target.copy(gun.position)
        else target.set(.052,-.03-reload*.14,driver.extension.visible?.10:.015).applyQuaternion(gun.quaternion).add(gun.position)
        reach(l,target)
      }else{
        const lift=arm.rotation.x
        bend(l.arm,lift+.16,0,-s*(1.32-.023*breathing))
        bend(l.elbow,0,-s*(.41+Math.max(0,-lift)*.24))
      }
    }
    if(sprint>.001){
      // Keep the weapon grip solved by reach() while the legs decelerate.
      for(const j of joints){
        if(!gun.visible||!j.upper)j.bone.quaternion.slerp(j.sample,sprint)
      }
      hips.bone.position.lerp(sample,sprint)
    }
    if(release>0){
      release=Math.max(0,release-dt/.2)
      const weight=release*release*(3-2*release)
      for(const j of releaseJoints)j.bone.quaternion.slerp(j.held,weight)
    }
    // Feet stay planted through the crouch and dodge. Retain the airborne
    // interval of the imported running cycle.
    if(sprint<.999){
      figure.updateWorldMatrix(true,false)
      figure.updateMatrixWorld(true)
      const adjust=lowest()*(1-sprint)
      hips.bone.position.y-=adjust
      if(gun.visible)gun.position.y-=adjust*.01
    }
  }
  let wheelAngle=NaN,hidden=false
  function sit(parent:Group,place:SeatId,wheel:Object3D,inside:boolean){
    const driving=place==='driver'
    if(seat===place&&inside===hidden&&(!driving||wheelAngle===wheel.rotation.z))return
    reset()
    seat=place
    wheelAngle=wheel.rotation.z
    hidden=inside
    grip(driving?.96:.42)
    sprint=idleShift=release=aimWeight=0
    gun.visible=false
    raised=0
    if(figure.parent!==parent) parent.add(figure)
    const scale=.8
    figure.scale.setScalar(scale)
    figure.rotation.set(0,Math.PI,0)
    figure.position.set(0,places[place].eye-.49-base.y*.01*scale,-.045)
    head.bone.scale.setScalar(inside?.001:1)
    for(const l of limbs){
      bend(l.thigh,-1.41,0,-l.s*.066)
      bend(l.knee,1.47)
      l.knee.bone.scale.setScalar(place.startsWith('rear')?.605:.65)
      bend(l.foot,-.06)
      if(driving){
        target.set(-l.s*column.radius*.943,column.radius*.333,0).applyQuaternion(wheel.quaternion).add(wheel.position)
        target.sub(parent.position).sub(figure.position).applyQuaternion(figure.quaternion).divideScalar(scale)
      }else target.set(l.s*.17,1.132,.313)
      reach(l,target)
    }
  }
  for(const part of driver.root.children)part.visible=false
  stand()
  animate(0,0,undefined,0,0,false)
  return {figure,mesh,animate,sit,
    leave(){if(seat)animate(0,0,undefined,0,0,true)},
    glance(yaw:number,nod:number){if(seat)bend(head,nod,yaw)},
    detail(distance:number){
      const next=hasFar&&distance>(distant?21:25)
      if(next===distant)return
      distant=next
      geo.setDrawRange(next?near:0,next?far.length:near)
    },
    get action(){return seat??(sprint>.5?'run':'foot')},
    dispose(){
      mixer.stopAllAction()
      mixer.uncacheRoot(scene)
      figure.removeFromParent()
      equipment.dispose()
      mesh.skeleton.dispose()
      geo.dispose()
      material.dispose()
    },
  }
}
