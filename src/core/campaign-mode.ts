import { cue, receiptSound } from '../audio/effects'
import { bestiary } from '../investigation/case-file'
import { applyCampaign, newCampaign } from '../missions/campaign'
import type { Campaign, CampaignAction } from '../missions/campaign'
import { generateContract, hasProof } from '../missions/director'
import { openCampaignStore } from '../save/campaign-store'

const money = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const dollars = (cents: number) => `$${money.format(cents / 100)}`

export function createCampaignMode(signal: AbortSignal) {
  const initial = newCampaign(crypto.getRandomValues(new Uint32Array(1))[0]!)
  let state = initial
  let offer = generateContract(state.seed, state.index)
  let store: Awaited<ReturnType<typeof openCampaignStore>> | undefined
  let ready = false
  let busy = false
  let message = 'Carregando a campanha…'
  const wallet = document.querySelector<HTMLElement>('#campaign-wallet')!
  const contract = document.querySelector<HTMLElement>('#campaign-contract')!
  const destination = document.querySelector<HTMLElement>('#campaign-location')!
  const progress = document.querySelector<HTMLElement>('#campaign-progress')!
  const storage = document.querySelector<HTMLElement>('#campaign-save')!
  const action = document.querySelector<HTMLButtonElement>('#campaign-action')!

  function update(next: Campaign) {
    if (next.seed !== state.seed || next.index !== state.index) offer = generateContract(next.seed, next.index)
    state = next
  }

  function render() {
    if (signal.aborted) return
    wallet.textContent = `Carteira da equipe · ${dollars(state.wallet)}`
    contract.textContent = ready ? `${offer.site.title} · ${dollars(offer.payout)}` : ''
    destination.textContent = ready ? offer.site.location : ''
    progress.textContent = !ready ? '' : state.phase === 'settled' ? 'Concluído. Recompensa registrada.'
      : state.phase === 'offered' ? `Rumor de Blackwood. Ameaça relatada: ${bestiary[offer.anchor].name}.`
        : hasProof(state.evidence) ? 'Identificado. Siga ao marcador de início e use a contramedida da espécie.'
          : 'Aceito. Registre dois indícios independentes no local. O evento no acostamento pode substituir o segundo.'
    storage.textContent = message
    action.textContent = state.phase === 'settled' ? 'Buscar próximo contrato' : 'Aceitar contrato'
    action.hidden = state.phase === 'accepted'
    action.disabled = !ready || busy || (state.phase === 'settled' && state.index >= 100_000)
  }

  async function transact(command: CampaignAction): Promise<'applied' | 'ignored' | 'failed'> {
    if (!ready || busy || signal.aborted) return 'failed'
    busy = true
    message = store ? 'Salvando campanha…' : 'Armazenamento indisponível. Progresso nesta sessão.'
    const background = command.type === 'world-time' || command.type === 'milestones' || command.type === 'travel' || (command.type === 'market' && command.action.kind === 'road')
    if (!background) render()
    try {
      if (store) {
        const result = await store.transact(command)
        update(result.state)
        message = result.recovered ? 'Campanha recuperada da cópia anterior.' : 'Campanha salva neste navegador.'
        return result.changed ? 'applied' : 'ignored'
      }
      if (command.type === 'checkpoint') return 'failed'
      const next = applyCampaign(state, command)
      const changed = next !== state
      update(next)
      return changed ? 'applied' : 'ignored'
    } catch {
      message = 'Falha ao salvar. O registro anterior foi preservado. Tente a ação novamente.'
      return 'failed'
    } finally {
      busy = false
      if (!background || message.startsWith('Falha')) render()
    }
  }

  async function execute(command: CampaignAction) {
    const result = await transact(command)
    if (result === 'applied' && !signal.aborted) {
      const sound = receiptSound(command)
      if (sound) cue(sound)
    }
    return result
  }

  async function dispatch(command: CampaignAction) {
    return await execute(command) !== 'failed'
  }

  action.addEventListener('click', () => {
    void dispatch({ type: state.phase === 'settled' ? 'next' : 'accept', id: offer.id })
  }, { signal })

  void (async () => {
    try {
      const connection = await openCampaignStore(initial)
      if (signal.aborted) { connection.close(); return }
      store = connection
      const result = await store.transact()
      update(result.state)
      message = result.recovered ? 'Campanha recuperada da cópia anterior.' : 'Campanha salva neste navegador.'
    } catch {
      store?.close()
      store = undefined
      message = 'Campanha local indisponível. Progresso nesta sessão.'
    } finally {
      ready = true
      render()
    }
  })()
  render()

  return {
    get state() { return state },
    get offer() { return offer },
    get ready() { return ready },
    get busy() { return busy },
    dispatch, execute,
    dispose() { store?.close() },
  }
}
