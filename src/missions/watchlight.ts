import { isHunterId } from '../characters/exploration'
import type { HunterId } from '../characters/exploration'
import { award } from '../progression/progression'
import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const watchTitle = 'A última entrega'
export const mast = { x:-9, z:-60 }
export const locker = { x:-7.2, z:.3 }
export const desk = { x:0, z:-2.4 }
export const mailbag = (seed:number) => ({ x:-21, z:seed%2 ? -76 : -69 })
export const reference = (seed:number) => ({ pulses:2+seed%4, height:2+Math.floor(seed/4)%3 })
export type WatchStage = 'lens' | 'coil' | 'built' | 'lit' | 'delivered'
export function validWatch(stage:unknown,owned:boolean):stage is WatchStage {
  return stage==='lens' || (owned && (stage==='coil' || stage==='built' || stage==='lit' || stage==='delivered'))
}
export const lastLetter = '“Mãe, vou chegar antes da primeira geada. Se o farol apagar, não saia de casa. Guardei as coordenadas na fita.” O envelope tem a data de amanhã.'
export function watchGoal(state:Campaign) {
  switch (state.watch) {
    case 'lens': return state.estate?.bunker ? 'Entre no bunker e retire a bobina do armário à esquerda.' :
      state.contractTotal || state.fixedPaid.length ? 'Use G no bunker pelo ramal a oeste, depois do Posto Pinheiro. Desbloqueie o acesso gratuito e entre.' :
        'Conclua um contrato ou uma caçada para liberar o bunker. A lente ficará guardada.'
    case 'coil': return 'Na mesa central do bunker, alinhe as ondas e monte o farol de vigília.'
    case 'built': return 'Volte ao poste a oeste da rodovia e instale o farol com E.'
    case 'lit': return 'Siga as pegadas luminosas a noroeste do poste. Abra a mala com E.'
    case 'delivered': return 'A fita do carteiro ativou a central de escuta. Consulte as reservas da estrada abaixo.'
    default: return 'Procure o poste âmbar no acostamento oeste, entre o malote e a curva. A pé, use E.'
  }
}
export const watchDestination = (stage?:WatchStage) =>
  stage==='delivered' ? undefined : stage==='lens'||stage==='coil' ? 'bunker' : 'watch'
export const watchActions = {
  start:'Examinar a luz do poste', lens:'Recuperar bobina', coil:'Calibrar o farol',
  built:'Instalar farol de vigília', lit:'Abrir mala do carteiro',
}
export type WatchAction = {
  type:'watch'; step:keyof typeof watchActions; actor:HunterId; room:string|undefined; position:Point
  settings?:ReturnType<typeof reference>
}
export function canUseWatch(state:Campaign,room:string|undefined,p:Point) {
  const step=state.watch
  if (step==='delivered') return false
  const inside=step==='lens'||step==='coil'
  if (inside ? room!=='bunker'||!state.estate?.bunker : room!==undefined) return false
  const spot=step==='lens' ? locker : step==='coil' ? desk : step==='lit' ? mailbag(state.seed) : mast
  return Math.hypot(p.x-spot.x,p.z-spot.z)<=2.65
}
export function applyWatch(state:Campaign,action:WatchAction):Campaign {
  if (!isHunterId(action.actor) || action.step!==(state.watch??'start') ||
      !canUseWatch(state,action.room,action.position)) return state
  switch (action.step) {
    case 'start': return {...state,watch:'lens'}
    case 'lens': return {...state,watch:'coil'}
    case 'coil': {
      const mark=reference(state.seed)
      if (action.settings?.pulses!==mark.pulses || action.settings.height!==mark.height) return state
      return {...state,watch:'built',progression:award(state.progression,action.actor,'craft',24)}
    }
    case 'built': return {...state,watch:'lit'}
    case 'lit': return {...state,watch:'delivered',progression:award(state.progression,action.actor,'investigate',16)}
  }
}
