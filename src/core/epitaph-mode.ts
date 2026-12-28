import { epitaphSteps, letterClue, nearEpitaph } from '../missions/epitaph'
import { transmit } from '../ui/dispatch'
import type { Point } from '../world/training-ground'
import type { createCampaignMode } from './campaign-mode'

export function createEpitaphMode(campaign:ReturnType<typeof createCampaignMode>, signal:AbortSignal,
  locate:()=>{room:string;point:Point}|undefined, route:(id:'prisao'|'cemetery')=>void, focus:()=>void) {
  const button = document.querySelector<HTMLButtonElement>('#epitaph-action')!
  const guide = document.querySelector<HTMLElement>("#epitaph-guide")!
  const hints = ["Cemitério da Colina · Leia a lápide com vela junto à entrada.", "Prisão do Desfiladeiro · Procure o livro no fim do corredor central.", "Cemitério da Colina · Devolva a placa na última lápide com vela, longe da estrada."]
  const tips = [
    'Prisão do Desfiladeiro · Primeira cela à direita da entrada, junto à cama.',
    'Gaveta 17 na mesa com faixa azul à direita do arquivo.',
    'Mostre a foto a Inês Vale perto do bar de Silent Creek.',
  ]
  let saving = false
  let previousStage = -1, previousLetter = -1
  function target() {
    const loc = locate(), stage = campaign.state.epitaph ?? 0
    if (!loc || !campaign.ready) return
    const clue = letterClue(campaign.state, loc.room, loc.point)
    if (clue) return { stage: campaign.state.valeLetter ?? 0, room: loc.room, point: {...loc.point}, step: clue, letter: true }
    if (!nearEpitaph(stage,loc.room,loc.point)) return
    return {stage,room:loc.room,point:{...loc.point},step:epitaphSteps[stage]!, letter: false}
  }
  button.addEventListener('click',async()=>{
    const current = target()
    if (!current || saving) return
    focus()
    saving = button.disabled = true
    const {stage,room,point,step} = current
    const result = await campaign.execute({type:current.letter ? 'vale-letter' : 'epitaph',stage,room,point},true)
    saving = false
    if (signal.aborted) return
    if (current.letter) {
      transmit('A última carta', result === 'applied' ? step.line : 'Não foi possível registrar a pista. Tente novamente.')
      return
    }
    if (result === 'applied' && stage < 2) route(stage === 0 ? 'prisao' : 'cemetery')
    transmit('O nome apagado',result === 'applied' ? step.line : result === 'ignored' ?
      'Abra espaço para um kit médico e tente novamente.' : 'Falha ao salvar. Tente novamente.')
  },{signal})
  return () => {
    const stage = campaign.state.epitaph ?? 0
    const letter = campaign.state.valeLetter ?? 0
    if (stage !== previousStage || letter !== previousLetter) {
      previousStage = stage
      previousLetter = letter
      const lines = []
      if (hints[stage]) lines.push('O nome apagado · ' + hints[stage])
      if (stage && tips[letter]) lines.push('A última carta · ' + tips[letter])
      guide.textContent = lines.join(' • ')
      guide.hidden = !lines.length
    }
    const current = target()
    if (button.hidden !== !current) button.hidden = !current
    if (button.disabled !== saving) button.disabled = saving
    if (current && button.textContent !== current.step.label) button.textContent = current.step.label
  }
}
