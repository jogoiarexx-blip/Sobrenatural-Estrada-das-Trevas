import { rectangle } from '../blackwood/layout'
import { dailyMinute } from '../environment/cycle'

// An existing block facing the road now houses two walk-up counters.
export const arcade={bounds:rectangle(-19,-1416,15,13),height:5.4,color:0x706664}
export const forecourt=rectangle(-14,-1402.5,28,14)
export const squareSites={
  cafe:{name:'Café da Serra',x:-22.6,z:-1408.45},
  farol:{name:'Rádio Farol',x:-15.4,z:-1408.45},
  receiver:{name:'Receptor da praça',x:-19,z:-1401.7},
}
export type SquareSite=keyof typeof squareSites
export const counters=['cafe','farol'] as const
export const squareObstacles=[
  ...counters.map(key=>rectangle(squareSites[key].x,-1408.97,5.72,1.06)),
  rectangle(-19,-1401.7,1.45,.82),
]
export const locals={
  bia:{name:'Bia Ramos',role:'Dona do café',tint:0xb43d28,hair:0x38261d,skin:0xce9064,trim:0xffdc97},
  otavio:{name:'Otávio Vale',role:'Radialista',tint:0x395576,hair:0xa69381,skin:0xbf8659,trim:0x87ceef},
  lara:{name:'Lara',role:'Mineira',tint:0x40a899,hair:0x38251d,skin:0xb78863,trim:0xf6ad44},
  davi:{name:'Davi',role:'Mineiro',tint:0xca622e,hair:0x43281b,skin:0xb78863,trim:0xf6ad44},
} as const
export type Local=keyof typeof locals
export const localIds=Object.keys(locals) as Local[]
export function onDuty(shop:typeof counters[number],minute:number) {
  const hour=dailyMinute(minute)/60
  return shop==='cafe'?hour>=6&&hour<21:hour>=16||hour<2
}

// Timetables use world minutes, so the same walk resumes after streaming or waiting.
export function squareRoutine(id:Local,minute:number,rescued:boolean,storm:boolean) {
  const hour=dailyMinute(minute)/60
  const at=(x:number,z:number,activity:string)=>({x,z,activity,direction:x< -19?1:-1,stride:0})
  function walk(left:number,right:number,z:number,speed:number,activity:string) {
    const width=right-left
    const phase=(minute*speed)%(2*width+6)
    const offset=Math.max(0,Math.min(phase,width,2*width+3-phase))
    return {x:left+offset,z,activity,direction:phase<width+3?1:-1,
      stride:offset>0&&offset<width?Math.sin(phase*5):0}
  }
  if(id==='bia'){
    if(onDuty('cafe',minute)) return at(-24.38,-1407.92,'Servindo café')
    if(!storm && (hour>=5&&hour<6||hour>=21&&hour<22)) return walk(-25,-19.7,-1405.9,.84,'Feira da praça')
  } else if(id==='otavio'){
    if(onDuty('farol',minute)) return at(-13.67,-1407.92,'No ar')
    if(!storm&&hour>=14&&hour<16) return walk(-18,-12,-1404.8,1.06,'Colhendo entrevistas')
  } else if(rescued&&id==='lara'&&hour>=6&&hour<22){
    if(storm||hour<9||hour>=18) return at(-20.82,-1407.92,'Mesa da janela')
    return walk(-25,-13,-1403.3,1.2,'Inspecionando a linha')
  } else if(rescued&&id==='davi'&&(hour>=12||hour<3)){
    if(storm||hour>=20||hour<3) return at(-17.19,-1407.92,'Afinando o transmissor')
    return walk(-24,-12.8,-1406.6,.74,'Revisando os cabos')
  }
}
