import type { Campaign } from './campaign'
import { maximumMinute,periodAt,startMinute } from '../world/environment/cycle'
import type { Point } from '../world/training-ground'
import { squareSites } from '../world/region/square'
import type { Local,SquareSite } from '../world/region/square'

export const frequencyTitle='A voz da praça'
export type FrequencyStage=1|2|3|7
export type FrequencyAction={type:'frequency';site:SquareSite;position:Point;minute:number;dial?:number}
export const validFrequency=(s:unknown):s is FrequencyStage=>s===1||s===2||s===3||s===7
export function broadcastCode(seed:number){
  const base=720+10*(seed%6)
  const offset=[-20,10,20,-10][Math.floor(seed/6)%4]!
  return {base,offset,target:base+offset}
}
function testimony(seed:number,site:'cafe'|'farol'){
  const {base,offset}=broadcastCode(seed)
  return site==='cafe'?'O rádio do turno marcava '+base+' kHz quando ouvimos o chamado.':
    'O mostrador está descalibrado. Ajuste '+Math.abs(offset)+' kHz '+(offset>0?'acima':'abaixo')+' da leitura de Lara.'
}
export function frequencyClue(seed:number,site:'cafe'|'farol'){
  return (site==='cafe'?'Lara · ':'Davi · ')+testimony(seed,site)
}
export function squareGoal(state:Campaign) {
  if(state.shaft!=='safe') return 'Visite os balcões da praça. Para investigar a voz, evacue Lara e Davi no Poço Nove.'
  switch(state.frequency){
    case 1:return 'Leia a anotação de Davi na Rádio Farol.'
    case 2:return 'Pegue o recibo de Lara no Café da Serra.'
    case 3:return 'Sintonize o receptor no centro da praça entre 20h e 05h30. Você pode esperar no café.'
    case 7:return 'A chamada terminou. Lara e Davi reconheceram a voz do operador. A praça voltou a ficar em silêncio.'
    default:return 'Procure o recibo no café e a anotação na rádio, em qualquer ordem.'
  }
}
export function haunting(state:Campaign,minute:number){
  return state.shaft==='safe'&&state.frequency!==7&&periodAt(minute)==='night'
}
export function squareLine(id:Local,s:Campaign,minute:number) {
  const solved=s.frequency===7,night=haunting(s,minute)
  switch(id) {
    case 'bia':return solved?'Voltei a ouvir os grilos. Ontem, pela primeira vez, ninguém veio pedir café depois de fechar.':
      s.shaft==='safe'?'Lara deixou o pedido do turno no balcão. Vire o recibo. Ela escreveu alguma coisa atrás.':
      'Guardo duas canecas para o pessoal do Poço Nove. A última equipe que desceu ainda não voltou.'
    case 'otavio':return solved?'A última transmissão foi um agradecimento. Guardei a fita para as famílias.':
      night?'O estúdio está desligado. Aquela voz está saindo do aparelho no meio da praça.':
      'A Rádio Farol entra no ar às quatro da tarde. Antes disso deixo as notas técnicas na janela.'
    case 'lara':return solved?'Era a voz do Silas. Foi ele quem avisou que a água estava subindo.':
      'Lá embaixo eu ouvia um homem contando os capacetes. '+testimony(s.seed,'cafe')
    case 'davi':return solved?'O Silas terminou a chamada. Agora posso devolver o rádio à família dele.':
      'A água entrou no aparelho. '+testimony(s.seed,'farol')
  }
}
export function inReach(site:SquareSite,p:Point) {
  const q=squareSites[site]
  return (site==='receiver'||p.z>q.z)&&Math.hypot(p.x-q.x,p.z-q.z)<=2.65
}
export function applyFrequency(s:Campaign,a:FrequencyAction):Campaign {
  const stage=s.frequency??0
  if (s.shaft!=='safe'||stage===7||!Number.isInteger(a.minute)||a.minute<(s.world?.minute??startMinute)||
      a.minute>maximumMinute||!inReach(a.site,a.position)) return s
  const bit=a.site==='cafe'?1:a.site==='farol'?2:4
  if (stage&bit) return s
  if (bit===4&&(stage!==3||!haunting(s,a.minute)||a.dial!==broadcastCode(s.seed).target)) return s
  const frequency=stage|bit
  return validFrequency(frequency)?{...s,frequency,world:{minute:a.minute,roadside:s.world?.roadside??0}}:s
}
