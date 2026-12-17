import { hunterRadius } from '../characters/exploration'
import { isGroundFree } from '../world/training-ground'
import type { Point, Rectangle } from '../world/training-ground'
import type { Campaign } from '../missions/campaign'

export const title = 'Abaixo da linha'
export const gate = -9
export const end = -39
// The two drifts meet behind the central pillar. All walls block movement and camera rays.
export const walls:Rectangle[] = [
  {minX:-1.8,maxX:1.8,minZ:-9.1,maxZ:-8.6},
  {minX:-1.1,maxX:1.1,minZ:-32,maxZ:-14},
  {minX:-5,maxX:-4.45,minZ:end,maxZ:gate},
  {minX:4.45,maxX:5,minZ:end,maxZ:gate},
]
export const cabinets:Rectangle[] = [
  {minX:-4.45,maxX:-3.92,minZ:-29.54,maxZ:-28.46},
  {minX:3.92,maxX:4.45,minZ:-29.54,maxZ:-28.46},
  {minX:-.5,maxX:.5,minZ:-9.7,maxZ:-9.1},
]
const tunnel = { bounds:{minX:-5,maxX:5,minZ:end,maxZ:gate}, obstacles:[...walls,...cabinets] }
export const controls = [
  {bit:1,x:-4.32,z:-29,label:'Religar circuito âmbar'},
  {bit:2,x:4.32,z:-29,label:'Religar circuito azul'},
  {bit:4,x:0,z:-9.25,label:'Baixar a chave geral'},
] as const
export type Circuit = 1 | 2 | 3 | 7
export type CircuitAction = {type:'circuit';bit:number;position:Point;room:string}
export function validCircuit(code:unknown):code is Circuit {
  return code===1 || code===2 || code===3 || code===7
}
export function controlAt(p:Point, code=0) {
  if (code===7 || !isGroundFree(p,hunterRadius,tunnel)) return
  return controls.find(c=> !(code & c.bit) && (c.bit!==4 || (code===3 && p.z < -9.1)) &&
    Math.hypot(c.x-p.x,c.z-p.z)<=1.95)
}
export function reconnect(state:Campaign, action:CircuitAction):Campaign {
  if (action.room!=='galeria') return state
  const item=controlAt(action.position,state.circuit)
  if (!item || item.bit!==action.bit) return state
  const circuit=(state.circuit??0)|item.bit
  return validCircuit(circuit)?{...state,circuit}:state
}
export function goal(code=0) {
  if (code===7) return 'Energia restaurada. Os dois túneis estão seguros.'
  if (code===3) return 'Volte à grade e acione a chave geral pelo lado dos túneis.'
  if (code) return 'Use a passagem do fundo para chegar ao circuito '+(code===1?'azul.':'âmbar.')
  return 'Entre na Galeria do Eco. Passe ao lado da mesa de escuta e religue os dois circuitos com E.'
}
