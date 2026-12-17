import { MathUtils, Vector3 } from 'three'
import type { Object3D, PerspectiveCamera } from 'three'
import { road } from './route'
import type { Shot } from './route'

export function director(camera:PerspectiveCamera) {
  const from=new Vector3(),to=new Vector3()
  const anchor=new Vector3()
  let locked=false
  return (shot:Shot,progress:number,car:Object3D,s:number,zoom:number,centered=false) => {
    const u=progress*progress*(3-2*progress)
    const side=Math.sin(u*Math.PI)
    let fov=38, shift=.183
    const tall=camera.aspect<1
    // Stay within the road corridor. All elevated views drop to a chase shot before the tunnel.
    const set=(x:number,y:number,z:number,tx:number,ty:number,tz:number,angle:number)=>{
      from.set(x,y,z)
      to.set(tx,ty,tz)
      fov=angle
    }
    switch(shot) {
      case 'frente': set(-2.67-u*1.75,.91+side*.43,-6.48+u*1.72,0,.88,-.25,35);break
      case 'traseira': set(-2+u*3.6,1.85+u*1.4,6.35+side,0,.84,0,37);break
      case 'lateral': set(-5.32,1.31+.45*side,2.35-u*5,0,.81,0,48);break
      case 'roda': set(-2.18,.43+side*.22,-2.55+u*.69,-.82,.53,-1.21,55);break
      case 'aérea': set(-2,17+side*9,7+u*10,0,0,-4,51);break
      case 'dupla': set(.042-.084*u,1.15,-.746,0,1.139,-.113,78);break
      case 'capô': set(0,1.21,-1.15,0,1,-12,57);break
      case 'acostamento': {
        if(!locked){
          const stop=s+34,point=road(stop)
          anchor.set(point.x-4,point.y+1.33,-stop)
          locked=true
        }
        set(0,0,0,0,.86,0,MathUtils.clamp(204/anchor.distanceTo(car.position),9,55))
        break
      }
      case 'serra': set(-7-side*7,15+side*4,39-u*13,0,0,-3,32);break
      case 'painel': set(-.305+.17*u,1.23,-.187,-.21,.87,-.74,60);break
      case 'retrovisor': set(0,1.295,-.52,0,1.23,.6,50);break
      case 'panorama': set(-4*side,6+side*5,-13+u*4,0,1,1.2,41);break
    }
    const inside=['dupla','painel','retrovisor'].includes(shot)
    if(shot==='dupla'||shot==='retrovisor') shift=.116
    if(camera.aspect>1.93) shift=.239
    if(tall) {
      shift=inside ? .01 : .015
      if(!inside) from.multiplyScalar(1.4)
      fov=Math.min(123,fov*1.84)
      if(shot==='dupla') from.z=-.759
    }
    if(centered) shift=0
    if(shot==='retrovisor') shift=-shift
    const pos=(point:Vector3)=>point.applyQuaternion(car.quaternion).add(car.position)
    if(shot==='acostamento') from.copy(anchor)
    else { locked=false; pos(from) }
    pos(to)
    camera.position.copy(from)
    camera.lookAt(to)
    camera.fov=fov*(1-zoom*.29)
    camera.setViewOffset(camera.aspect*1000,1000,-shift*camera.aspect*1000,tall?62:0,camera.aspect*1000,1000)
    return inside
  }
}
