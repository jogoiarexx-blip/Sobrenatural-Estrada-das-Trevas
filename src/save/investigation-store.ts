import { databaseFor } from './profile'
import { decodeJournal, emptyJournal, encodeJournal, mergeRecords } from '../investigation/journal'
import type { JournalState } from '../investigation/journal'

const database = 'sobrenatural-estradas-das-trevas'
const store = 'investigation'
const primary = 'quarto-12'
const backup = 'quarto-12-backup'

export async function openInvestigationStore() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseFor(database), 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store)
    }
    let blocked = false
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new Error('Armazenamento em uso.'))
    }
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
  })
  db.onversionchange = () => db.close()

  return {
    load(): Promise<{ state: JournalState; recovered: boolean; unreadable: boolean }> {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly')
        const data = tx.objectStore(store)
        const main = data.get(primary)
        const previous = data.get(backup)
        tx.oncomplete = () => {
          const current = decodeJournal(main.result)
          const fallback = decodeJournal(previous.result)
          resolve({
            state: current ?? fallback ?? emptyJournal(),
            recovered: !current && !!fallback,
            unreadable: !current && !fallback && (main.result !== undefined || previous.result !== undefined),
          })
        }
        tx.onabort = () => reject(tx.error)
      })
    },
    save(state: JournalState): Promise<JournalState> {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite')
        const data = tx.objectStore(store)
        const main = data.get(primary)
        const previous = data.get(backup)
        let merged = state
        previous.onsuccess = () => {
          const current = decodeJournal(main.result)
          merged = mergeRecords(current ?? decodeJournal(previous.result) ?? emptyJournal(), state)
          if (current) data.put(encodeJournal(current), backup)
          data.put(encodeJournal(merged), primary)
        }
        tx.oncomplete = () => resolve(merged)
        tx.onabort = () => reject(tx.error)
      })
    },
    close() { db.close() },
  }
}
