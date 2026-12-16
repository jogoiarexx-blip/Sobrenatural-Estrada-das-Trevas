import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const passengerTitle = 'A passageira da 17'
export const stations = [
  ['OFF','Rádio desligado'], ['91,7','Aurora • Notícias'], ['98,3','Rota 17 • Rock'], ['107,9','Linha morta'],
] as const
export type Station = 0 | 1 | 2 | 3
export type Passage = 'waiting' | 'aboard' | 'air' | 'home'
export const waiting = { x:5.2, z:-120 }
export const drop = { x:5.2, z:-245 }
export const firstCall = 'Meu nome é Lídia. Perdi o último ônibus. Estou diante do Alvorada, com uma mala vermelha.'
export const lastCall = 'Minha irmã ainda me espera no posto. Na Aurora todos vão ouvir. Na linha morta, só ela.'
export const destination = (stage?:Passage) => stage === 'waiting' ? 'motelIn' : stage === 'aboard' ? 'blackwood' : undefined
export const goal = (stage?:Passage) => {
  switch (stage) {
    case 'waiting': return 'Pare o sedã na entrada do motel. Use E para dar carona a Lídia.'
    case 'aboard': return 'Pare em frente ao Posto Pinheiro. Com C, escolha 91,7 para divulgar ou 107,9 para falar só com a irmã. Confirme com E.'
    case 'air': return 'A Aurora recebeu ligações de três cidades. Outras famílias reconheceram o ônibus que nunca chegou.'
    case 'home': return 'Uma voz respondeu pelo rádio. “Eu guardei sua chave, Lídia.” A mala desapareceu do banco de trás.'
    default: return 'No sedã parado, use C até 107,9 FM. Atenda a chamada com E.'
  }
}
export type PassageAction = {
  type:'passenger'; step:Passage; station:Station; driver:boolean; position:Point; speed:number
}
export function nearStop(p:Point, target:Point) {
  return Math.hypot(p.x-target.x,p.z-target.z)<=10
}
export function nextPassage(stage:Passage|undefined, station:Station, point:Point):Passage|undefined {
  if (!stage && station===3) return 'waiting'
  if (stage==='waiting' && nearStop(point,waiting)) return 'aboard'
  if (stage==='aboard' && nearStop(point,drop)) {
    if (station===1) return 'air'
    if (station===3) return 'home'
  }
}
export function applyPassage(state:Campaign, event:PassageAction):Campaign {
  if (!event.driver || !Number.isFinite(event.position.x) || !Number.isFinite(event.position.z) ||
      !(Math.abs(event.speed)<=.35) || !event.step ||
      nextPassage(state.passenger,event.station,event.position)!==event.step) return state
  return {...state, passenger:event.step}
}
