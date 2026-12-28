import { nearestContact } from '../network/relations'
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

// Optional investigation. Copy the evidence so the room stays intact on return.
export const letterClues = [
  { x: 14.8, z: 14, label: 'Copiar a inscrição da cela', line: '“Inês, deixei a carta no arquivo. Gaveta 17.” Procure a mesa com a faixa azul à direita do arquivo.' },
  { x: 6, z: -19, label: 'Fotografar a carta da gaveta 17', line: '“Se alguém disser que fugi, mostre a ordem de soltura. Elias.” Leve a foto a Inês Vale, perto do bar de Silent Creek.' },
] as const
export type LetterAction = { type: 'vale-letter'; stage: number; room: string; point: Point }

export function letterClue(state: Campaign, room: string, point: Point) {
  if (!state.epitaph || room !== 'prisao' || state.valeLetter === 2 || state.valeLetter === 3) return
  const clue = letterClues[state.valeLetter ?? 0]
  if (clue && Math.abs(point.z - clue.z) <= 1.75 && Math.hypot(point.x-clue.x, point.z-clue.z) <= 2.45) return clue
}

export function resolveLetter(state: Campaign, action: LetterAction): Campaign {
  if (!state.epitaph || action.stage !== (state.valeLetter ?? 0)) return state
  if (action.stage === 2) {
    if (action.room !== 'outdoor' || nearestContact(action.point, 2.8) !== 'ines') return state
    return { ...state, valeLetter: 3 }
  }
  if (!letterClue(state, action.room, action.point)) return state
  return { ...state, valeLetter: action.stage === 0 ? 1 : 2 }
}
