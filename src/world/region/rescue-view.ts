import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { pointFromCar } from '../../vehicles/car-footprint'
import type { CarPose } from '../../vehicles/car-footprint'
import { present, sites } from '../../missions/road-rescue'
import type { Site } from '../../missions/road-rescue'
import type { Campaign } from '../../missions/campaign'
import type { SceneResources } from '../scene-resources'

// One shared box geometry. Only draw the open compartment or the nearby encounter.
export function createRescueView(scene:Scene, rear:Object3D, assets:SceneResources) {
  const material=new MeshBasicMaterial()
  const pivot=new Object3D()
  const color=new Color()
  const meshes:InstancedMesh[]=[]
  function batch(parent:Object3D,capacity:number) {
    const mesh=new InstancedMesh(assets.box,material,capacity)
    mesh.visible=false
    mesh.count=0
    parent.add(mesh)
    meshes.push(mesh)
    function part(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,rotation=0) {
      pivot.position.set(x,y,z)
      pivot.scale.set(w,h,d)
      pivot.rotation.z=rotation
      pivot.updateMatrix()
      mesh.setMatrixAt(mesh.count,pivot.matrix)
      mesh.setColorAt(mesh.count++,color.setHex(tint))
    }
    function refresh() {
      mesh.instanceMatrix.needsUpdate=true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
    return { mesh, part, refresh }
  }
  const lid=batch(rear,10)
  lid.mesh.position.set(0,1,1.4)
  lid.part(0,0,.38,1.56,.06,.76,0x111f29)
  lid.part(0,-.04,.37,1.43,.035,.6,0x26343f)
  lid.part(0,-.02,.75,1.53,.04,.035,0xc4b699)
  lid.part(0,-.085,.71,.14,.055,.045,0x807771)
  for (const side of [-1,1]) {
    lid.part(.62*side,-.07,.38,.045,.035,.55,0x596267)
    lid.part(.21*side,-.07,.39,.025,.04,.56,0x465360)
  }
  lid.refresh()
  const tray=batch(rear,32)
  tray.mesh.position.set(0,1,1.8)
  tray.part(0,0,0,1.58,.05,.76,0x0a1118)
  for (const side of [-1,1]) {
    tray.part(.755*side,.055,0,.035,.1,.75,0x536065)
    tray.part(0,.055,.36*side,1.53,.08,.03,0x444d50)
  }
  function suitcase(x:number,w:number,h:number,tint:number) {
    tray.part(x,.04+h/2,0,w,h,.47,tint)
    tray.part(x,h+.013,0,w+.012,.025,.486,0x242325)
    for (const side of [-1,1]) tray.part(x+w*.32*side,.055+h/2,0,.026,h+.018,.493,0xbaa67f)
    tray.part(x,h+.062,0,w*.33,.045,.052,0x161f23)
  }
  suitcase(-.49,.39,.19,0x837149)
  suitcase(.49,.39,.21,0x3b625f)
  const packedCount=tray.mesh.count
  suitcase(0,.47,.245,0xa84936)
  tray.part(0,.195,.238,.159,.046,.016,0xffe7b9)
  tray.part(0,.195,.239,.046,.152,.016,0xffe7b9)
  const fullCount=tray.mesh.count
  tray.refresh()

  function figure(site:Site) {
    const {x,z,tint}=sites[site]
    const body=batch(scene,40)
    const part=body.part
    body.mesh.position.set(x,.07,z)
    body.mesh.rotation.y=-.77
    const boot=0x282429, skin=0xd39770, leather=0x613931, coat=0xa24b34
    for (const side of [-1,1]) {
      part(.8*side,.46,-.48,.12,.92,.12,0x494547)
      part(.8*side,.81,-.48,.132,.18,.132,tint)
      part(.8*side,.93,-.48,.15,.05,.15,0xfbe0b1)
      part(.114*side,.185,.24,.177,.19,.61,0x33404c)
      part(.114*side,.16,.59,.19,.24,.23,boot)
    }
    part(0,.57,0,.48,.58,.33,coat)
    part(0,.34,0,.51,.09,.35,leather)
    part(0,.68,.17,.07,.43,.024,leather)
    part(.126,.719,.175,.104,.07,.02,0xefd29b)
    part(0,.875,.01,.46,.115,.356,0x2a5054)
    part(-.156,.73,.195,.10,.31,.04,0x316366,-.25)
    part(0,1.069,0,.303,.327,.287,skin)
    part(0,1.251,0,.346,.116,.352,boot)
    part(0,1.056,-.146,.34,.38,.115,boot)
    for (const side of [-1,1]) {
      part(.158*side,1.109,-.014,.047,.294,.246,boot)
      part(.075*side,1.087,.146,.041,.027,.02,0x332526)
    }
    part(.274,.571,.05,.133,.45,.17,leather,.17)
    part(.326,.301,.098,.125,.16,.14,skin)
    part(.31,.412,.088,.14,.063,.168,0xffdd99)
    const fixed=body.mesh.count
    let tick=-1
    return (visible:boolean,time:number) => {
      body.mesh.visible=visible
      if (!visible || tick===time) return
      tick=time
      body.mesh.count=fixed
      const angle=.6+Math.sin(time*.24)*.23
      const sx=Math.sin(angle),sy=Math.cos(angle)
      part(-.26-.25*sx,.78+.25*sy,.015,.13,.51,.15,coat,angle)
      part(-.26-.54*sx,.78+.54*sy,.015,.116,.157,.13,skin,angle)
      part(-.26-.69*sx,.78+.69*sy,.015,.086,.186,.11,0x252a30,angle)
      part(-.26-.8*sx,.78+.8*sy,.015,.117,.118,.14,tint,angle)
      body.refresh()
    }
  }
  const figures=[figure(0),figure(1)] as const
  let openedAt=0
  let wasOpen=false
  let wasNear=false
  function frame(camera:PerspectiveCamera,pose:CarPose,stage:Campaign,open:boolean,near:boolean,reduced:boolean,time:number) {
    if (open!==wasOpen) {
      openedAt=performance.now()
      wasOpen=open
      lid.mesh.visible=tray.mesh.visible=open
    }
    if (open) {
      const progress=reduced ? 1 : Math.min(1,(performance.now()-openedAt)/390)
      const lift=1-(1-progress)**3
      lid.mesh.rotation.x=-1.6*lift
      tray.mesh.count=stage.rescue ? packedCount : fullCount
      tray.mesh.scale.y=Math.max(.001,lift)
      const eye=pointFromCar(pose,{x:-.16,z:4.15})
      const focus=pointFromCar(pose,{x:camera.aspect>1.32 ? .98 : 0,z:1.84})
      camera.position.set(eye.x,2.34,eye.z)
      camera.lookAt(focus.x,1.16,focus.z)
    }
    if (!near && !wasNear) return open
    wasNear=near
    for (const i of [0,1] as const) {
      figures[i](near && present(stage.rescue,stage.seed,i),reduced ? 0 : Math.floor(time*12))
    }
    return open
  }
  return { frame, dispose() {
    for (const mesh of meshes) { mesh.removeFromParent(); mesh.dispose() }
    material.dispose()
  }}
}
