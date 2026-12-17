import { hunterRadius } from '../characters/exploration'
import type { Campaign } from '../missions/campaign'
import type { Interior } from '../world/blackwood/interior-data'
import { isGroundFree } from '../world/training-ground'
import type { Point } from '../world/training-ground'

export const shaftTitle='Poço Nove'
export const lift={x:0,z:-37.35}
export const landing={x:0,z:-51}
export const miners=[
  {id:'lara',name:'Lara',x:-6.15,z:-60},
  {id:'davi',name:'Davi',x:6.15,z:-60},
] as const
export const chains=[
  {id:'west',name:'âmbar',x:-3.1,z:-67.5},
  {id:'east',name:'azul',x:3.1,z:-67.5},
] as const
export const shaftRoom:Interior={
  id:'galeria',height:6,doorways:[],furniture:[],walls:0x34434c,floor:0x435158,
  ground:{bounds:{minX:-7.2,maxX:7.2,minZ:-72.5,maxZ:-47},obstacles:
    chains.map(c=>({minX:c.x-.51,maxX:c.x+.51,minZ:c.z-.47,maxZ:c.z+.47}))},cameraWalls:[],
}
export type Chain=typeof chains[number]
export type Stage='lara'|'davi'|'pair'|'west'|'east'|'drained'|'safe'
export type ShaftAction={type:'shaft'; room:string;position:Point;event:'lara'|'davi'|'escape'|
  {chain:Chain['id'];origin:Point}}
export const near=(p:Point,q:Point,r=1.95)=>Math.hypot(p.x-q.x,p.z-q.z)<=r
export const fighting=(s?:Stage)=>s==='pair'||s==='east'||s==='west'
export const drained=(s?:Stage)=>s==='drained'||s==='safe'
export const freed=(s:Stage|undefined,id:'lara'|'davi')=>s===id||fighting(s)||drained(s)
export const wet=(p:Point,s?:Stage)=>!drained(s)&&p.z< -55&&p.z>=-72.5&&Math.abs(p.x)<4.25
export function validShaft(value:unknown):value is Stage {
  return typeof value==='string' && ['lara','davi','pair','west','east','drained','safe'].includes(value)
}
export function objective(s?:Stage) {
  switch (s) {
    case 'safe':return 'Lara e Davi chegaram à superfície. O poço está drenado.'
    case 'drained':return 'Volte ao elevador com Lara e Davi e suba com E.'
    case 'west':return 'Falta a corrente azul. O próximo golpe é mais rápido.'
    case 'east':return 'Falta a corrente âmbar. O próximo golpe é mais rápido.'
    case 'pair':return 'Bata numa corrente com E e saia do círculo antes do golpe.'
    case 'lara':return 'Encontre Davi na passarela direita.'
    case 'davi':return 'Encontre Lara na passarela esquerda.'
    default:return 'Siga os capacetes amarelos nas duas passarelas. Use E para libertar os mineiros.'
  }
}
export function shaftTarget(p:Point,s?:Stage) {
  if (near(p,landing,2.15)) return {label:s==='drained'?'Evacuar os mineiros':'Subir à galeria',id:'up'} as const
  for (const m of miners) if (!freed(s,m.id)&&near(p,m)) return {label:'Libertar '+m.name,id:m.id} as const
  if (fighting(s)) for (const c of chains) if (s!==c.id && near(p,c,1.65))
    return {label:'Bater na corrente '+c.name,id:'strike',chain:c} as const
}
function playable(p:Point) {
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&isGroundFree(p,hunterRadius,shaftRoom.ground)
}
export function resolveShaft(state:Campaign,a:ShaftAction):Campaign {
  const s=state.shaft,p=a.position
  if (state.circuit!==7||a.room!=='galeria'||!playable(p)||s==='safe') return state
  const event=a.event
  if (event==='escape') return s==='drained'&&near(p,landing,2.15)?{...state,shaft:'safe'}:state
  if (typeof event==='string') {
    if (shaftTarget(p,s)?.id!==event) return state
    return {...state,shaft:s?'pair':event}
  }
  const q=shaftTarget(event.origin,s)
  if (!playable(event.origin)||q?.id!=='strike'||q.chain.id!==event.chain||near(p,q.chain,impactRadius)) return state
  return {...state,shaft:s==='pair'?event.chain:'drained'}
}

export const impactRadius=2.65
// Only a deliberately struck chain can break. Roaming attacks lock onto the hunter's previous position.
export class Undertow {
  attack?:{target:Point;chain?:Chain;origin:Point;remaining:number;duration:number}
  recovery=0
  splash?:Point
  private patrol=3
  strike(p:Point,s?:Stage) {
    const t=shaftTarget(p,s)
    if (t?.id!=='strike'||this.attack||this.recovery>0) return false
    const duration=s==='pair'?3:2
    this.attack={target:t.chain,chain:t.chain,origin:{...p},remaining:duration,duration}
    return true
  }
  step(dt:number,p:Point,s?:Stage) {
    if (this.recovery>0) {this.recovery=Math.max(0,this.recovery-dt);return}
    if (!fighting(s)) return
    if (!this.attack) {
      if (p.z> -62) {this.patrol=3;return}
      this.patrol-=dt
      if (this.patrol>0) return
      const duration=s==='pair'?2.3:1.7
      this.attack={target:{...p},origin:{...p},duration,remaining:duration}
      return 'warning'
    }
    const hit=this.attack
    hit.remaining-=dt
    if (hit.remaining>0) return
    this.splash=hit.target
    this.attack=undefined
    this.recovery=1.1
    this.patrol=s==='pair'?5:3.8
    if (near(p,hit.target,impactRadius)) return 'hurt'
    if (!hit.chain) return 'miss'
    return {chain:hit.chain.id,origin:hit.origin}
  }
}
