import { databaseFor } from './profile'
import { applyCampaign, decodeCampaign, encodeCampaign } from '../missions/campaign'
import type { Campaign, CampaignAction } from '../missions/campaign'

const name = 'sobrenatural-campanha'
const slot = 'campanha'

export async function openCampaignStore(initial: Campaign) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseFor(name), 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore(slot)
    request.onerror = () => reject(request.error)
    request.onblocked = () => { blocked = true; reject(new Error('Campanha em uso.')) }
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
  })
  db.onversionchange = () => db.close()
  function transact(action?: CampaignAction) {
    return new Promise<{ state: Campaign; recovered: boolean; changed: boolean }>((resolve, reject) => {
      const tx = db.transaction(slot, 'readwrite')
      const data = tx.objectStore(slot)
      const primary = data.get('principal')
      const backup = data.get('anterior')
      const reserve = data.get('reserva-propriedade')
      let result: { state: Campaign; recovered: boolean; changed: boolean } | undefined
      reserve.onsuccess = () => {
        const current = decodeCampaign(primary.result)
        const previous = decodeCampaign(backup.result)
        const safe = current || previous ? undefined : decodeCampaign(reserve.result)
        if (!current && !previous && !safe &&
            (primary.result !== undefined || backup.result !== undefined || reserve.result !== undefined)) {
          tx.abort()
          return
        }
        const old = current ?? previous ?? safe ?? initial
        const state = action ? applyCampaign(old, action) : old
        const checkpoint = action?.type === 'checkpoint' && !!state.estate?.[action.site]
        const propertyChanged = action?.type === 'property' && state !== old
        result = { state, recovered: !current && !!(previous || safe), changed: state !== old || checkpoint }
        if (checkpoint || !current || !previous || state !== old || primary.result.schemaVersion !== 3) {
          const envelope = encodeCampaign(state)
          // Os dois registros contêm a mesma liquidação confirmada. A recuperação preserva saldo e recibo juntos.
          const settled = action && ['negatives', 'gallery', 'train', 'broadcast', 'read', 'overnight', 'relay', 'story', 'settle', 'fixed-settle', 'market', 'workshop', 'milestones', 'travel', 'world-time', 'road-event', 'network', 'sponsored'].includes(action.type)
          data.put(envelope, 'principal')
          if (checkpoint || propertyChanged || !previous || settled) data.put(envelope, 'anterior')
          else if (current) data.put(encodeCampaign(current), 'anterior')
          if (checkpoint || propertyChanged) data.put(envelope, 'reserva-propriedade')
        }
      }
      tx.onabort = () => reject(tx.error ?? new Error('Registro de campanha inválido.'))
      tx.oncomplete = () => resolve(result!)
    })
  }

  return { transact, close: () => db.close() }
}
