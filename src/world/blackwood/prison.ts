import type { Furnishing } from './interior-data'
import type { Piece } from './room-fixtures'

// Same plan drives the collision boxes and the packed decorative mesh.
export function prisonPlan() {
  const furniture: Furnishing[] = []
  const pieces: Piece[] = [], lit: Piece[] = []
  function solid(x:number,z:number,width:number,depth:number,height:number,color:number) {
    furniture.push({x,z,width,depth,height,color})
  }
  for (const side of [-1,1]) {
    for (let i=0;i<8;i++) {
      const z = 14 - i*4
      solid(side*11,z+2,12,.22,4.4,0x606860)
      solid(side*15,z,1.6,3,.55,0x596e71)
      solid(side*5,z-.8,.25,2.4,3.6,0x373d40)
      for (let j=0;j<10;j++) pieces.push({x:side*5.16,y:1.8,z:z-1.9+j*.24,w:.09,h:3.6,d:.08,tint:0x879694})
      pieces.push({x:side*15,y:.64,z:z-1,w:1.25,h:.18,d:.62,tint:0xb7b199},
        {x:side*5,y:3.73,z,w:.42,h:.26,d:4,tint:0x393e40})
      lit.push({x:side*10,y:4.35,z,w:1.8,h:.12,d:.24,tint:0xc4eaea})
    }
    solid(side*11,-16,12,.22,4.4,0x606860)
    // Visitor benches, mess tables and archive stacks flank the patrol aisle.
    for (const z of [18.8,21]) solid(side*5,z,6,.8,.65,0x704f39)
    for (const z of [-19,-22]) {
      solid(side*6,z,5,1.5,1,0x866542)
      solid(side*13,z,6,.9,2.7,0x494e50)
      for (const y of [.55,1.2,1.85,2.5]) pieces.push({x:side*13,y,z:z+.46,w:5.9,h:.1,d:.1,tint:0xbeb395})
    }
  }
  for (let z=-22;z<24;z+=4) lit.push({x:0,y:4.35,z,w:2.8,h:.1,d:.35,tint:0xffe5ad})
  // Scratched tally by the first bunk and a blue stripe on drawer 17.
  for (let i=0;i<5;i++) pieces.push({x:16.95,y:1.22,z:13.7+i*.14,w:.08,h:.44,d:.046,tint:0x302d26})
  lit.push({x:14.8,y:.58,z:14,w:.5,h:.05,d:.36,tint:0xffde92})
  pieces.push({x:6,y:.71,z:-18.22,w:1.4,h:.34,d:.08,tint:0x226fab},
    {x:6,y:.71,z:-18.15,w:.42,h:.065,d:.09,tint:0xdac79b})
  lit.push({x:6,y:1.03,z:-19,w:.44,h:.05,d:.34,tint:0xffdfad})
  solid(0,-23,3,1.3,1.05,0x765436)
  lit.push({x:0,y:1.1,z:-23,w:.65,h:.08,d:.48,tint:0xffcf79})
  return {data:{schemaVersion:1,id:'prisao',width:34,depth:50,height:4.5,walls:0x777f78,floor:0x53585a,furniture},pieces,lit}
}
