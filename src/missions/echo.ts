import type { Point } from '../world/training-ground'
import type { Campaign } from './campaign'

export const echoTitle = 'O último apito'
export const echoSites = [
  { id:'station', name:'Estação da Serra', bit:1, x:-18, z:-1439 },
  { id:'mine', name:'Arquivo da Mina', bit:2, x:-20, z:-1479 },
  { id:'gallery', name:'Galeria do Eco', bit:4, x:-18, z:-1511 },
] as const
export type EchoSite = typeof echoSites[number]
export type EchoStage = 1 | 2 | 3 | 7
export type EchoAction = { type:'echo'; site:EchoSite['id']; position:Point; reply?:string }

export function validEcho(stage:unknown): stage is EchoStage {
  return stage === 1 || stage === 2 || stage === 3 || stage === 7
}

export function echoRoute(stage = 0) {
  return echoSites.find(site => !(site.bit & stage))?.id
}

export function echoGoal(stage = 0) {
  if (stage === 7) return 'O último turno voltou. A chapa do mineiro identifica a folha de ponto em Sangue na Mina.'
  if (stage === 3) return 'Devolva o chamado na entrada da Galeria do Eco. Use o EMF a pé.'
  return 'Use Y → Detector EMF no pátio '+(stage === 1 ? 'do Arquivo da Mina' : 'da Estação da Serra')+'. Registre com I.'
}

// The return train passes the archive first. The count stays fixed for this campaign.
export function echoCode(seed:number) {
  const station = 1 + (seed & 1)
  const mine = 3 + ((seed >>> 1) & 1)
  return { station, mine, reply: mine+'–'+station }
}

export function echoNotes(state:Campaign) {
  const code = echoCode(state.seed), stage = state.echo ?? 0
  const notes:string[] = []
  if (stage & 1) notes.push('Estação · '+code.station+' '+(code.station===1?'apito':'apitos')+'. “Na ida, eu saía da plataforma e passava pelo arquivo.”')
  if (stage & 2) notes.push('Arquivo · '+code.mine+' batidas. “Se eu sumir, me chama pelo caminho de volta.”')
  if (stage === 7) notes.push('Galeria · A luz do capacete se apaga. Na chapa de Elias há dois nomes que voltaram a assinar a folha depois de mortos.')
  return notes
}

export function echoReading(point:Point, stage = 0) {
  if (stage === 7 || point.z > -1415) return
  for (const site of echoSites) {
    if (stage & site.bit) continue
    const dx = site.x-point.x, dz = site.z-point.z
    const range = Math.hypot(dx,dz)
    if (!(range <= 16)) continue
    const level = range <= 2 ? 5 : range <= 4 ? 4 : range <= 7 ? 3 : range <= 11 ? 2 : 1
    const direction = Math.abs(dx) > Math.abs(dz) ? (dx>0?'Leste':'Oeste') : (dz>0?'Sul':'Norte')
    return {site,level,direction,range}
  }
}

export function applyEcho(state:Campaign, action:EchoAction):Campaign {
  const found = echoReading(action.position,state.echo)
  if (!found || found.level !== 5 || found.site.id !== action.site) return state
  if (found.site.id === 'gallery') {
    if (state.echo !== 3 || action.reply !== echoCode(state.seed).reply) return state
    return {...state,echo:7}
  }
  if (action.reply !== undefined) return state
  const next = (state.echo ?? 0) | found.site.bit
  return validEcho(next) ? {...state,echo:next} : state
}
