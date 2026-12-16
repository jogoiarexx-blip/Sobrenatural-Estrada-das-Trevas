import { Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'
import type { Scene } from 'three'
import type { SceneResources } from '../scene-resources'
import { mast, mailbag } from '../../missions/watchlight'


// The pole shares the road sector's solid and lamp batches. The light is the
// last part, so it can change colour without rebuilding the whole sector.
export function watchPost(center:number) {
  const parts:{at:[number,number,number];scale:[number,number,number];color:number}[]=[]
  const iron=0x293637, copper=0xb27849
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    parts.push({at:[mast.x+x,y,mast.z+z-center],scale:[w,h,d],color})
  }
  box(0,.17,0,.62,.34,.62,0x6b6a66)
  box(0,1.58,0,.2,2.67,.2,iron)
  box(0,1.04,0,.55,.68,.43,0x485355)
  for(const side of [-1,1]) {
    box(.28*side,1.04,0,.042,.58,.39,copper)
    box(0,1.04,.22*side,.36,.4,.027,iron)
    box(0,1.09,.24*side,.25,.17,.04,0xf1c579)
    box(0,1.86,side*.08,1.35,.34,.09,0x366052)
    box(0,1.86,side*.14,.98,.065,.038,0xffe3a7)
    box(.3*side,2.56,0,.05,.67,.05,iron)
  }
  for (const y of [2.22,2.88]) box(0,y,0,.75,.09,.75,iron)
  box(0,2.95,0,.48,.1,.48,copper)
  for(const y of [2.36,2.74]) box(0,y,0,.51,.035,.51,copper)
  box(0,2.55,0,.47,.5,.47,0xffe38e)
  return parts
}

export function createWatchView(scene:Scene,assets:SceneResources,seed:number) {
  const material=new MeshBasicMaterial()
  const mesh=new InstancedMesh(assets.box,material,64)
  const t=new Object3D(), color=new Color()
  const amber=0xffbe59, teal=0x8dffdc, iron=0x293637, copper=0xb27849
  const end=mailbag(seed)
  const dx=end.x-mast.x, dz=end.z-mast.z
  const heading=Math.atan2(dx,dz)
  let started:number|undefined
  mesh.position.set(mast.x,0,mast.z)
  mesh.visible=false
  scene.add(mesh)
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,yaw=0) {
    t.position.set(x,y,z)
    t.scale.set(w,h,d)
    t.rotation.y=yaw
    t.updateMatrix()
    mesh.setMatrixAt(mesh.count,t.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(tint))
  }
  mesh.count=0
  box(dx,.29,dz,.93,.57,.4,0x87432b)
  box(dx,.45,dz,.97,.26,.46,0xae663a)
  box(dx,.61,dz,.49,.16,.09,iron)
  box(dx,.68,dz,.42,.04,.065,copper)
  for (const side of [-1,1]) {
    box(dx+side*.32,.32,dz,.07,.6,.47,0x472a23)
    box(dx,.36,dz+side*.24,.16,.15,.033,amber)
  }
  box(dx+.11,.645,dz,.34,.05,.21,0xffedbb)
  const trailStart=mesh.count
  for(let i=0;i<24;i++) {
    const u=(i+1)/26
    const offset=(i%2 ? .13 : -.13)+Math.sin(u*6)*.9
    const x=dx*u+Math.cos(heading)*offset
    const z=dz*u-Math.sin(heading)*offset
    box(x,.055,z,.17,.043,.25,teal,heading)
    box(x-.206*Math.sin(heading),.054,z-.206*Math.cos(heading),.125,.042,.108,0x45ccb8,heading)
  }
  mesh.computeBoundingSphere()
  mesh.instanceMatrix.needsUpdate=true
  mesh.instanceColor!.needsUpdate=true
  return {
    show(visible:boolean,time:number,reduced:boolean) {
      mesh.visible=visible
      if(!visible) return
      started??=time
      mesh.count=trailStart+2*(reduced?24:Math.min(24,Math.floor((time-started)*10)))
    },
    dispose(){mesh.removeFromParent();mesh.dispose();material.dispose()},
  }
}
