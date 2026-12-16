import { databaseFor } from './profile'
import { hunterIds, hunterRadius, isHunterId } from '../characters/exploration'
import type { HunterId, Exploration } from '../characters/exploration'
import { included } from '../missions/crews'
import type { Crew } from '../missions/crews'
import { fitsInTrainingArea } from '../vehicles/car-footprint'
import type { CarPose } from '../vehicles/car-footprint'
import { seatOrder } from '../vehicles/training-car'
import type { SeatId, TrainingCar } from '../vehicles/training-car'
import { isGroundFree } from '../world/training-ground'
import type { GroundLayout } from '../world/training-ground'

type Member={id:HunterId; x:number; z:number; facing:number; hp:number; seat?:SeatId}
export type Position={crew:Crew; actor:HunterId; car:CarPose; members:Member[]; yaw:number}
type Summary={seed:number;seconds:number;updated:number;position?:Position}

export function validPosition(p:Position,ground?:GroundLayout) {
  if(!p || !['bob','trio','partners'].includes(p.crew) || !isHunterId(p.actor) || !included(p.crew,p.actor) ||
    !Number.isFinite(p.yaw) || !p.car || ![p.car.x,p.car.z,p.car.yaw].every(Number.isFinite) ||
    (ground && !fitsInTrainingArea(p.car,ground)) || !Array.isArray(p.members) || p.members.length!==3) return false
  const seats=new Set<SeatId>()
  const ids=new Set<HunterId>()
  for(const member of p.members) {
    if(!member || !isHunterId(member.id) || ids.has(member.id) ||
      ![member.x,member.z,member.hp,member.facing].every(Number.isFinite) || member.hp<=0 || member.hp>100) return false
    ids.add(member.id)
    if(member.seat!==undefined) {
      if(!included(p.crew,member.id) || !seatOrder.includes(member.seat) || seats.has(member.seat)) return false
      seats.add(member.seat)
    } else if(ground && !isGroundFree(member,hunterRadius,ground)) return false
  }
  return true
}

export function readSummary(seed:number,key=databaseFor('sobrenatural-rota')):Summary|undefined {
  try {
    const data=JSON.parse(localStorage.getItem(key)??'null') as Summary|null
    if(data?.seed===seed && Number.isFinite(data.seconds) && data.seconds>=0 &&
      Number.isFinite(data.updated) && data.updated>0 && data.updated<=Date.now() && (!data.position || validPosition(data.position))) return data
  }catch { /* Ignore damaged optional metadata. */ }
}

export function roadSnapshot(seed:number,exploration:Exploration,car:TrainingCar,ground:GroundLayout,
  crew:()=>Crew,safe:()=>boolean,signal:AbortSignal) {
  const key=databaseFor('sobrenatural-rota')
  const previous=readSummary(seed,key)
  let position=previous?.position
  let seconds=previous?.seconds??0,stored=seconds
  function save(){
    if(stored===seconds) return
    if(safe()) {
      const next:Position={crew:crew(),actor:exploration.activeId,car:{...car.pose},yaw:exploration.yaw,
        members:hunterIds.map(id=>{
          const {position,facing,hp}=exploration.states[id]
          return {id,...position,facing,hp,seat:car.seatOf(id)}
        })}
      if(validPosition(next,ground)) position=next
    }
    try{localStorage.setItem(key,JSON.stringify({seed,seconds,position,updated:Date.now()}))}
    catch { /* The campaign remains usable without optional local metadata. */ }
    stored=seconds
  }
  signal.addEventListener('abort',save,{once:true})
  window.addEventListener('pagehide',save,{signal})
  document.addEventListener('visibilitychange',save,{signal})
  document.getElementById('pause-title-menu')?.addEventListener('click',save,{signal,capture:true})
  return {
    tick(delta:number){seconds+=delta;if(seconds-stored>=10) save()},
    restore(setCrew:(value:Crew)=>void){
      if(!position || !validPosition(position,ground)) return false
      setCrew(position.crew)
      Object.assign(car.pose,position.car)
      car.sync()
      for(const m of position.members){
        exploration.place(m.id,{x:m.x,z:m.z},m.facing)
        exploration.states[m.id].hp=m.hp
        if(m.seat) car.board(m.id,car.pose,m.seat)
      }
      exploration.select(position.actor)
      exploration.yaw=position.yaw
      return true
    },
  }
}
