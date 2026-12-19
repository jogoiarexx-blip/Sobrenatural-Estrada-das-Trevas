import { rectangle } from '../blackwood/layout'
import type { Building } from '../blackwood/layout'
import type { Point } from '../training-ground'

// Coordinates in metres. Every block has two exits and a recessed forecourt.
export const highlandBlocks = [
  { name:'Vila do Pinhal', south:-201, north:-335, stop:-268, wall:0x984d40, trim:0xe1bc88 },
  { name:'Vila das Águas', south:-959, north:-1024, stop:-991, wall:0x447776, trim:0xabcdd3 },
  { name:'Fundição Velha', south:-1462, north:-1516, stop:-1489, wall:0x674f45, trim:0xd69b42 },
] as const
export const highlandAxisX = 96
export const valleyEdge = 146
export const spanX = 113
export const highlandBuildings: Building[] = []
export const laybys = highlandBlocks.map(({stop})=>rectangle(107,stop,22,14))
for(const [i,block] of highlandBlocks.entries()){
  const {south,north,stop,wall}=block
  const count=i===0?6:3
  for(let j=0;j<count;j++){
    const z=south+(north-south)*(j+.5)/count
    highlandBuildings.push({bounds:rectangle(76,z,14+(j%2)*5,i===2?7:9),
      height:[3.8,6.1,4.4,7.8,5.2,4.1][(j+2*i)%6]!,color:j%2?0x91836c:wall})
  }
  highlandBuildings.push({bounds:rectangle(118,stop-13,21,10),height:[5.3,7.8,9.3][i]!,color:wall},
    {bounds:rectangle(122,stop+12,12,9),height:4.6,color:[0x66726b,0xb59575,0x776c60][i]!})
}

const node=(x:number,z:number,name:string)=>({x,z,name})
const [pines,water,foundry]=highlandBlocks
export const ridgeNodes={
  groveIn:node(1.5,pines.north,'Trevo do Pinhal'),
  groveWest:node(46,pines.north,'Avenida dos Cedros'),
  groveSouth:node(highlandAxisX,pines.south,'Entrada do Pinhal'),
  groveTurn:node(highlandAxisX,pines.stop,'Pátio do Pinhal'),
  pineVillage:node(111,pines.stop,pines.name),
  groveNorth:node(highlandAxisX,pines.north,'Estrada da Serra'),
  ridgePass:node(123,-513,'Alto dos Pinheiros'),
  ridgeBend:node(78,-733,'Curva do Vale'),
  lakeEast:node(highlandAxisX,water.south,'Entrada da Vila das Águas'),
  waterTurn:node(highlandAxisX,water.stop,'Pátio das Águas'),
  waterVillage:node(111,water.stop,water.name),
  waterNorth:node(highlandAxisX,water.north,'Saída da Vila das Águas'),
  quarry:node(75,-1110,'Pedreira'),
  spanSouth:node(spanX,-1248,'Ponte Alta'),
  spanNorth:node(spanX,-1308,'Alto da Cascata'),
  ridgeMine:node(86,-1390,'Encosta da Mina'),
  furnaceSouth:node(highlandAxisX,foundry.south,'Entrada da Fundição'),
  furnaceTurn:node(highlandAxisX,foundry.stop,'Pátio da Fundição'),
  foundry:node(111,foundry.stop,foundry.name),
  furnaceNorth:node(highlandAxisX,foundry.north,'Saída da Fundição'),
}
export const ridgeAxis=[
  'groveSouth','groveTurn','groveNorth','ridgePass','ridgeBend','lakeEast','waterTurn',
  'waterNorth','quarry','spanSouth','spanNorth','ridgeMine','furnaceSouth','furnaceTurn','furnaceNorth',
] as const
export const ridgeSegments=ridgeAxis.slice(1).map((to,i)=>({from:ridgeAxis[i]!,to,ridge:true}))

export function ridgeX(z:number) {
  for (const {from,to} of ridgeSegments) {
    const a=ridgeNodes[from],b=ridgeNodes[to]
    if(z<=a.z && z>=b.z) return a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)
  }
}

export function byRidge({x,z}:Point){
  const axis=ridgeX(z)
  return axis!==undefined && Math.abs(x-axis)<7
}

// Keep service prompts off the through lane and the pumps clear of the turn.
export const serviceBays=highlandBlocks.map(({name,stop})=>({
  id:'serra',name:'Posto · '+name,lot:rectangle(110,stop,15,12),
  pump:rectangle(116,stop,.95,2.6),
}))
