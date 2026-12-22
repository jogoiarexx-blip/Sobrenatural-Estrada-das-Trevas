import { bagLimit } from '../economy/market'
import type { Campaign } from './campaign'
import type { Point } from '../world/training-ground'

export const epitaphSteps = [
  {room:'outdoor',x:-12,z:-998,label:'O nome apagado · Ler a lápide',line:'Uma placa de detento sob a pedra. Procure o registro na mesa ao fundo da Prisão do Desfiladeiro.'},
  {room:'prisao',x:0,z:-21.5,label:'Abrir o livro de detentos',line:'A última página diz “Elias Vale, libertado”. Devolva a placa à lápide no canto oposto, junto à vela.'},
  {room:'outdoor',x:-24,z:-1008,label:'Devolver a placa de Elias',line:'A terra se aquieta. Uma voz agradece e um kit médico aparece ao pé da lápide.'},
] as const
export type EpitaphAction = {type:'epitaph';stage:number;room:string;point:Point}
export function nearEpitaph(stage:number,room:string,point:Point) {
  const step = epitaphSteps[stage]
  return !!step && step.room === room && Math.hypot(step.x-point.x,step.z-point.z) <= (stage === 0 ? 5 : 2.6)
}
export function resolveEpitaph(state:Campaign, action:EpitaphAction):Campaign {
  const stage = state.epitaph ?? 0
  if (action.stage !== stage || !nearEpitaph(stage,action.room,action.point)) return state
  if (stage < 2) return {...state,epitaph:stage+1}
  const {economy} = state
  if (economy.bag.medkit >= bagLimit) return state
  return {...state,epitaph:3,economy:{...economy,bag:{...economy.bag,medkit:economy.bag.medkit+1}}}
}
