import { cue, receiptSound } from '../audio/effects'
import { updateBoard, contractSummary } from '../ui/trace-board'
import { applyCampaign, newCampaign } from '../missions/campaign'
import type { Campaign, CampaignAction } from '../missions/campaign'
import { generateContract } from '../missions/director'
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
  let settled = Promise.resolve()
  let settle: (() => void) | undefined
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
    progress.textContent = ready ? contractSummary(state, offer) : ''
    if (ready && !busy) updateBoard(state, offer)
    storage.textContent = message
    action.textContent = state.phase === 'settled' ? 'Buscar próximo contrato' : 'Aceitar contrato'
    action.hidden = state.phase === 'accepted'
    action.disabled = !ready || busy || (state.phase === 'settled' && state.index >= 100_000)
  }

  async function transact(command: CampaignAction): Promise<'applied' | 'ignored' | 'failed'> {
    if (!ready || busy || signal.aborted) return 'failed'
    busy = true
    settled = new Promise<void>(resolve => { settle = resolve })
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
      settle?.()
      settle = undefined
      if (!background || message.startsWith('Falha')) render()
    }
  }

  async function execute(command: CampaignAction, waitForSave = false) {
    while (waitForSave && busy && !signal.aborted) await settled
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

  const loaded=(async () => {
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
    loaded,
    get state() { return state },
    get offer() { return offer },
    get ready() { return ready },
    get busy() { return busy },
    dispatch, execute,
    dispose() { store?.close() },
  }
}
