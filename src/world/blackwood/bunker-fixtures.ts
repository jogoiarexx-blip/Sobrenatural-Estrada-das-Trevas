import type { Piece } from './room-fixtures'
import { desk, locker } from '../../missions/watchlight'

// Stock furniture supplies the collision volumes. Build the radio room on top.
export function furnishBunker(parts:Piece[], lamps:Piece[]) {
  const iron=0x283337, bronze=0xce9050, steel=0x687175, paper=0xe4d3ab
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,lit=false)=>
    (lit ? lamps : parts).push({x,y,z,w,h,d,tint})
  box(0,.86,desk.z,3.55,.09,1.74,0x513b30)
  box(0,.919,desk.z+.18,2.9,.025,1.09,0x2e534c)
  box(0,1.34,desk.z-.2,1.44,.85,.72,steel)
  box(0,1.34,desk.z+.18,1.29,.74,.06,iron)
  box(-.15,1.34,desk.z+.22,.85,.58,.03,0x15362f)
  for(let i=0;i<32;i++) {
    const y=1.34+.17*Math.sin(i*Math.PI/8)
    box(-.535+i*.025,y,desk.z+.24,.026,.057,.013,0x81ffdc,true)
  }
  for (let i=0;i<3;i++) {
    box(.455,1.12+i*.21,desk.z+.25,.14,.14,.09,bronze)
    box(.455,1.155+i*.21,desk.z+.301,.018,.07,.01,paper,true)
  }
  for(const side of [-1,1]) {
    box(side*1.1,1.21,desk.z-.28,.54,.57,.48,iron)
    for(let i=0;i<6;i++) box(side*1.1,1.05+i*.06,desk.z-.03,.4,.024,.02,steel)
    box(side*.62,.96,desk.z+.52,.53,.037,.31,paper)
    box(side*1.7,2.09,-5.79,1.68,1.5,.1,0x664532)
    for (let i=0;i<4;i++) {
      const x=side*1.7+((i%2)-.5)*.7
      const y=1.78+Math.floor(i/2)*.65
      box(x,y,-5.72,.48,.53,.06,paper)
      box(x,y+.18,-5.68,.05,.05,.04,0xa23f31)
      box(x,y,-5.68,.32,.16,.025,0x646b64)
    }
  }
  // Raised ribs, ventilation pipes and paired tape shelves along the north wall.
  for (const side of [-1,1]) {
    box(3.22*side,1.61,-5.79,.21,3.22,.22,iron)
    box(3.22*side,1.84,-5.65,.075,1.06,.1,0xffdfa0,true)
    for(const y of [2.68,2.87]) {
      box(side*4.45,y,-5.73,8.88,.097,.12,bronze)
      for(const x of [1,3.22,6.71,8.57]) box(side*x,y,-5.73,.12,.152,.17,steel)
    }
    box(side*4.69,1.21,-5.69,2.1,2.42,.35,iron)
    for(let row=0;row<4;row++) {
      const top=.65+row*.55
      box(side*4.69,top,-5.47,2.04,.071,.37,steel)
      for(let i=0;i<6;i++) {
        const x=side*(3.96+.29*i)
        box(x,top-.25,-5.43,.244,.428,.33,(i+row)%3===0?0xa25033:0x596863)
        box(x,top-.18,-5.25,.17,.105,.024,paper)
      }
    }
    box(.96*side,.425,-1.52,1.42,.83,.052,iron)
    for(const y of [.175,.433,.69]) {
      box(.96*side,y,-1.47,1.32,.228,.046,0x44524b)
      box(.96*side,y,-1.42,.42,.047,.06,bronze)
    }
  }
  for(let i=0;i<4;i++) {
    box(locker.x+.86,.21+i*.32,locker.z,.04,.29,2.21,iron)
    box(locker.x+.91,.21+i*.32,locker.z,.07,.06,.4,bronze)
    box(locker.x+.91,.21+i*.32,locker.z+.71,.07,.13,.29,paper)
  }
  box(locker.x,1.42,locker.z,1.75,.08,2.4,steel)
  box(locker.x,1.54,locker.z+.31,.51,.2,.41,iron)
  for(let i=0;i<6;i++) box(locker.x,1.67,locker.z+.12+i*.07,.45,.18,.045,bronze,true)
  for(const z of [-1.3,2.2]) {
    box(0,3.08,z,3.36,.16,.58,iron)
    for(const x of [-.73,.73]) box(x,2.985,z,1.34,.045,.3,0xfff2de,true)
  }
  // A painted line connects the component drawers and work surface.
  box(-3.95,.014,.3,4.26,.021,.095,bronze)
  for(const x of [-5.8,-2.1]) box(x,.016,.3,.13,.024,.57,bronze)
}
