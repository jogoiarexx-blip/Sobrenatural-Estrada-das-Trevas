import type { HunterId } from '../characters/exploration'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'
import { distance } from '../ai/local-navigation'

export type Crew = 'partners' | 'bob' | 'trio'
export const crewName = { partners: 'Jim e Sam', bob: 'Bob solo', trio: 'Trio' } as const
export const included = (crew: Crew, id: HunterId) => crew === 'trio' || (crew === 'bob') === (id === 'bob')
export function storyCrew(chapter: number): Crew {
  return chapter === 7 ? 'trio' : chapter === 3 || chapter === 5 ? 'bob' : 'partners'
}
export const signalTitle = 'Sinal de retorno'
export const receivers = {
  east: { x: 7.5, z: 2, name: 'Telefone leste' },
  west: { x: -7.5, z: -12, name: 'Telefone oeste' },
}
export const signalSteps = [
  { crew:'partners', at:'east', goal:'Jim e Sam • Gravem o chamado no telefone leste, adiante do sedã.' },
  { crew:'bob', at:'west', goal:'Bob • No telefone oeste, repita a sequência da gravação. Troque com 3.' },
  { crew:'trio', at:'west', goal:'Reúna o trio em Equipe. Com os três junto ao telefone oeste, cruze os sinais.' },
] as const
export const transcript = 'Sam — O apito começa agudo, cai até o grave e volta ao médio. Depois alguém diz o nome de Bob.'
export const signalEnding = 'Bob — A fita da mina é uma montagem. Ouçam o clique entre as palavras. Jim — Então ainda dá tempo de avisar o turno.'
export type SignalAction = { type:'signal'; stage:number; actor:HunterId; crew:Crew; members:Partial<Record<HunterId,Point>>; answer?:string }
export const signalAnswer = 'Agudo · Grave · Médio'
export function signalBlock(action:SignalAction):string {
  const step = signalSteps[action.stage]
  if (!step || step.crew !== action.crew || !included(step.crew,action.actor)) return 'Troque para a equipe desta etapa.'
  const site = receivers[step.at]
  for (const id of ['jim','sam','bob'] as const) {
    const point = action.members[id]
    if (!included(step.crew,id)) {
      if (point) return 'Separe as equipes antes de continuar.'
    } else if (!point || !(distance(site,point) <= (id === action.actor ? 2.65 : 6))) {
      return 'Aproxime a equipe do telefone. Use Equipe → Reagrupar se alguém ficou para trás.'
    }
  }
  return ''
}
export function applySignal(state:Campaign, action:SignalAction):Campaign {
  if (action.stage !== (state.signalStage ?? 0) || signalBlock(action) ||
    (action.stage === 1 && action.answer !== signalAnswer)) return state
  return { ...state, signalStage: action.stage + 1 }
}

// Passed once per trip in each storyline, including when the partner is on the radio.
export const roadCalls = [
  { z:-72, partners:'Vi uma ficha do quarto 12 na recepção do Motel Alvorada. Melhor dar uma olhada.',
    bob:'Bob, passamos pelo motel. Se ouvir a voz daquela menina, confira o quarto 12.' },
  { z:-206, partners:'O posto fica à esquerda, mais adiante. Dá para encher o tanque antes da serra.',
    bob:'O posto fica a oeste da estrada. Aproveita para abastecer antes de subir.' },
  { z:-785, partners:'Ouvi o sino de novo. No Foto Íris dá para ver quem estava na colina.',
    bob:'Bob, vamos conferir as fotos de Silent Creek. Procure a placa do Foto Íris.' },
  { z:-1330, partners:'Estamos chegando a Raven Falls. A lista do turno ainda está no Arquivo da Mina.',
    bob:'Bob, guarde o bilhete da estação. Compare o horário com a folha de ponto no arquivo.' },
] as const
