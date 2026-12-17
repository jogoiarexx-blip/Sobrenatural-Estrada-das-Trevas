import type { Piece } from '../world/blackwood/room-fixtures'
import { controls, end, gate } from './depths'

export const amber=0xffac39, blue=0x388aff
export function furnishDepths(parts:Piece[], lit:Piece[]) {
  const beam=0x624835, stone=0x2d353e, steel=0x505b66, pitch=0x151a21
  function add(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,glow=false) {
    const batch=glow?lit:parts
    batch.push({x,y,z,w,h,d,tint})
  }
  // The dividing wall has two openings, each wide enough for the whole party.
  add(0,3.86,gate,10,1.08,.23,stone)
  add(0,1.72,-23,2.2,3.44,18,stone)
  add(0,3.85,-24,9.5,1,30,pitch)
  add(0,.015,-24,9,.03,30,0x343c43)
  for (const side of [-1,1]) {
    const tone=side<0?amber:blue, center=side*2.8
    add(4.73*side,1.7,-24,.57,3.4,30,stone)
    add(4.37*side,2.42,-24,.12,.12,30,0xb46234)
    add(4.39*side,2.17,-24,.09,.09,30,steel)
    add(1.84*side,1.68,gate,.16,3.36,.3,beam)
    add(center,3.14,gate,1.71,.22,.32,pitch)
    add(center,3.14,gate+.17,1.47,.078,.045,tone,true)
    for(const offset of [-.55,.55]) add(center+offset,.083,-23,.074,.066,28,steel)
    for(let i=0;i<28;i++) add(center,.045,-9.62-i,1.56,.047,.165,beam)
    for(let i=0;i<7;i++) {
      const z=-11-4*i
      add(side*4.41,1.58,z,.19,3.17,.26,beam)
      if (i>0 && i<6) add(side*1.09,1.58,z,.18,3.17,.26,beam)
      add(center,3.18,z,3.49,.24,.27,beam)
      add(side*4.19,2.97,z,.54,.25,.26,beam)
      for(const y of [.41,2.7]) add(side*4.34,y,z,.17,.16,.31,steel)
      add(side*4.3,.49,z+.35,.13,.08,.37,tone,true)
      if (i%2===0) {
        add(center,2.95,z,.67,.24,.33,pitch)
        add(center,2.8,z,.49,.06,.23,tone,true)
      }
      for(let k=0;k<3;k++) add(side*4.44,.33+.8*k,z+1,
        .075+.036*((i+k)%3),.58+.1*(i%2),.9+((i+2*k)%3)*.44,k%2?0x404852:0x242930)
    }
    for (const z of [-32.02,-13.98]) {
      add(side*.7,1.47,z,.4,.11,.05,tone,true)
    }
    // Recessed, bolted electrical cabinets.
    const x=side*4.32
    add(x,1.43,-29,.34,1.74,1.04,steel)
    add(side*4.13,1.42,-29,.056,1.55,.87,pitch)
    add(side*4.08,1.92,-29,.05,.19,.7,tone,true)
    for(const dz of [-.23,0,.23]) add(side*4.04,1.31,-29+dz,.15,.46,.082,0xc48a41)
    add(side*4.03,1.08,-29,.22,.13,.68,tone,true)
    for(const dz of [-.4,.4]) add(side*4.31,2.78,-29+dz,.14,1.14,.14,steel)
    add(center,1.35,end+.15,1.55,2.7,.24,pitch)
    for (let i=0;i<6;i++) add(center,.39+i*.38,end+.31,1.46,.19,.14,beam)
  }
  const main=controls[2]
  add(0,1.34,main.z,.97,1.64,.34,pitch)
  add(0,1.92,main.z-.19,.63,.13,.06,0xe27557,true)
  add(0,1.29,main.z-.24,.11,.72,.14,steel)
  add(0,1.61,main.z-.31,.58,.14,.11,amber,true)
}
