import { bagLimit, goodIds } from '../economy/market'
import type { Good } from '../economy/market'
import { emptyRelations } from '../network/relations'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const rescueTitle = 'Ecos no acostamento'
export const rescueStop = -75
export const sites = [
  { name:'Marcos amarelos', x:9, z:rescueStop+5, tint:0xe3a540 },
  { name:'Marcos azuis', x:9, z:rescueStop-5, tint:0x60c4ff },
] as const
export type Site = 0 | 1
export type Rescue = 'packed' | 'yellow' | 'blue' | 'compared' | 'exposed' | 'saved' | 'delayed'
export type Cargo = Record<Good,number>
export const emptyCargo:Cargo = { ration:0, medkit:0, tools:0 }
export const cargoLimit = 12
export const totalCargo = (cargo:Cargo) => goodIds.reduce((sum,id)=>sum+cargo[id],0)
export function validCargo(raw:unknown):raw is Cargo {
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) return false
  const cargo=raw as Cargo
  return Object.keys(cargo).length===goodIds.length && goodIds.every(id=>Number.isSafeInteger(cargo[id]) && cargo[id]>=0)
    && totalCargo(cargo)<=cargoLimit
}
const goals = {
  packed:'Vá à Curva dos Pinheiros. A pé, examine as duas pulseiras com E.',
  yellow:'Confira a outra pulseira nos marcos azuis, 10 m ao norte.',
  blue:'Confira a outra pulseira nos marcos amarelos, 10 m ao sul.',
  compared:'Compare as pulseiras com a impressão invertida. Entregue a maleta à verdadeira Vera.',
  exposed:'O eco sumiu. Leve a maleta até a outra caçadora.',
  saved:'A patrulha levou Vera em segurança. No cascalho, só havia uma trilha de pegadas.',
  delayed:'A imitação atrasou o resgate, mas Vera voltou para casa. A voz dela ainda chama da curva.',
}
export const validRescue = (stage:unknown):stage is Rescue => typeof stage==='string' && Object.hasOwn(goals,stage)
export const rescueGoal = (stage?:Rescue)=>stage ? goals[stage] : 'A pé, aproxime-se do sedã parado e abra o porta-malas com T.'
export const complete = (stage?:Rescue)=>stage==='saved'||stage==='delayed'
export const examined = (stage:Rescue, site:Site)=>stage==='compared'||stage==='exposed'||complete(stage)
  || stage===(site===0?'yellow':'blue')
export const realSite = (seed:number):Site => seed%2===0 ? 0 : 1
// The two different end digits guarantee exactly one solution in every campaign.
export function badge(seed:number,site:Site) {
  const number = String([317,482,569,241][Math.floor(seed/2)%4])
  return site===realSite(seed) ? number : number.split('').reverse().join('')
}
export const imprint = (seed:number)=>badge(seed,realSite(seed)===0 ? 1 : 0)
export function present(stage:Rescue|undefined,seed:number,site:Site) {
  return !!stage && !complete(stage) && (stage!=='exposed'||site===realSite(seed))
}
export type RescueAction =
  | {type:'cargo'; good:Good; direction:'store'|'take'}
  | {type:'rescue'; kind:'pack'}
  | {type:'rescue'; kind:'inspect'|'help'; site:Site; position:Point}

export function applyRescue(state:Campaign,action:RescueAction):Campaign {
  if (action.type==='cargo') {
    const {good,direction}=action
    const cargo=state.cargo ?? emptyCargo
    const bag=state.economy.bag
    if (!goodIds.includes(good) || (direction!=='store' && direction!=='take')) return state
    const delta=direction==='store'?1:-1
    if (delta>0 ? !bag[good] || totalCargo(cargo)>=cargoLimit : !cargo[good] || bag[good]>=bagLimit) return state
    return {...state,cargo:{...cargo,[good]:cargo[good]+delta},
      economy:{...state.economy,bag:{...bag,[good]:bag[good]-delta}}}
  }
  const stage=state.rescue
  if (action.kind==='pack') return stage ? state : {...state,rescue:'packed'}
  const {site,position}=action
  if (!stage || (site!==0 && site!==1) || !present(stage,state.seed,site)) return state
  const location=sites[site]
  if (!(Math.hypot(position.x-location.x,position.z-location.z)<=2.8)) return state
  if (action.kind==='inspect') {
    if (examined(stage,site)) return state
    return {...state,rescue:stage==='packed' ? site===0?'yellow':'blue' : 'compared'}
  }
  if (action.kind!=='help' || (stage!=='compared' && stage!=='exposed')) return state
  if (site!==realSite(state.seed)) return {...state,rescue:'exposed'}
  const relations=state.relations ?? emptyRelations
  const delayed=stage==='exposed'
  const blackwood=Math.min(100,(relations.regions.blackwood??0)+(delayed?2:4))
  return {...state,rescue:delayed?'delayed':'saved',relations:{...relations,regions:{...relations.regions,blackwood}}}
}
