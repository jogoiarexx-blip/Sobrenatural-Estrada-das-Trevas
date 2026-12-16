import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { road } from './route'
import type { Shot } from './route'
import { cue } from '../audio/effects'

export const signs=['sombra','interferência','poste','figura','floresta','travessia','janelas','espelho','olhos'] as const
export function omens() {
  const root=new Group(),cube=new BoxGeometry()
  const dark=new MeshBasicMaterial({color:0x0b1019})
  const gold=new MeshBasicMaterial({color:0xffab53})
  for(const [x,y,w,h] of [[0,1,.48,1.31],[0,1.84,.31,.39],[-.09,1.87,.052,.023],[.09,1.87,.052,.023]] as const){
    const piece=new Mesh(cube,x?gold:dark)
    piece.scale.set(w,h,x ? .46 : .37)
    piece.position.set(x,y,0)
    root.add(piece)
  }
  let next=24+Math.random()*30,start=-30,station=0,last=-1
  let kind:typeof signs[number]='sombra'
  return {root,update(time:number,s:number,chapter:number,shot:Shot,area:number){
    if(time>next) {
      const count=chapter>=5?9:chapter>=3?8:5
      const choice=(last+1+Math.floor(Math.random()*(count-1)))%count
      last=choice
      kind=shot==='retrovisor' && chapter>=3?'espelho':signs[choice]!
      if(kind==='espelho' && shot!=='retrovisor') kind='floresta'
      if(kind==='janelas' && ![2,3,6,10,12,13,14].includes(area)) kind='poste'
      start=time
      station=s+(['frente','panorama','dupla','retrovisor'].includes(shot)?-7:25)
      next=time+32+Math.random()*46
      if(kind==='interferência'||kind==='espelho') cue('tuning')
      if(kind==='floresta'||kind==='olhos') cue('emf')
    }
    const t=time-start
    root.visible=t<2.9 && ['sombra','figura','travessia','espelho','olhos'].includes(kind)
    if(root.visible){
      const p=road(station)
      const x=kind==='travessia'?-5+t*4:kind==='espelho'?2:kind==='figura'?-4.6:-8
      root.position.set(p.x+x,p.y,-station)
      root.scale.setScalar(kind==='olhos'?1.58:1)
    }
    return {name:t<3?kind:'', blackout:t<3 && kind==='poste'?t*51:0, flicker:t<2.5 && kind==='janelas' && Math.sin(t*13)>.24}
  },dispose(){root.removeFromParent();cube.dispose();dark.dispose();gold.dispose()}}
}
