import { epitaphSteps, nearEpitaph } from '../missions/epitaph'
import { transmit } from '../ui/dispatch'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

export function createEpitaphMode(campaign:ReturnType<typeof createCampaignMode>, signal:AbortSignal,
  locate:()=>{room:string;point:Point}|undefined, route:(id:'prisao'|'cemetery')=>void) {
  const button = document.querySelector<HTMLButtonElement>('#epitaph-action')!
  const guide = document.querySelector<HTMLElement>("#epitaph-guide")!
  const hints = ["Cemitério da Colina · Leia a lápide com vela junto à entrada.", "Prisão do Desfiladeiro · Procure o livro no fim do corredor central.", "Cemitério da Colina · Devolva a placa na última lápide com vela, longe da estrada."]
  let previous = -1
  let saving = false
  function target() {
    const loc = locate(), stage = campaign.state.epitaph ?? 0
    if (!loc || !campaign.ready || !nearEpitaph(stage,loc.room,loc.point)) return
    return {stage,room:loc.room,point:{...loc.point},step:epitaphSteps[stage]!}
  }
  button.addEventListener('click',async()=>{
    const current = target()
    if (!current || saving) return
    saving = button.disabled = true
    const {stage,room,point,step} = current
    const result = await campaign.execute({type:'epitaph',stage,room,point},true)
    saving = false
    if (signal.aborted) return
    if (result === 'applied' && stage < 2) route(stage === 0 ? 'prisao' : 'cemetery')
    transmit('O nome apagado',result === 'applied' ? step.line : result === 'ignored' ?
      'Abra espaço para um kit médico e tente novamente.' : 'Falha ao salvar. Tente novamente.')
  },{signal})
  return () => {
    const stage = campaign.state.epitaph ?? 0
    if (stage !== previous) {
      previous = stage
      guide.hidden = stage >= hints.length
      guide.textContent = guide.hidden ? "" : "O nome apagado · " + hints[stage]
    }
    const current = target()
    button.hidden = !current
    button.disabled = saving
    if (current && button.textContent !== current.step.label) button.textContent = current.step.label
  }
}
