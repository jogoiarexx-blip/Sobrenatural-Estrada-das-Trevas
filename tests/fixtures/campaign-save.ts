import type { Page } from '@playwright/test'
import { encodeCampaign } from '../../src/missions/campaign'
import type { Campaign } from '../../src/missions/campaign'

export async function seedCampaign(page: Page, state: Campaign) {
  await page.goto('./third-party-notices.txt')
  await page.evaluate(envelope => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('sobrenatural-campanha', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('campanha')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const database = request.result
      const tx = database.transaction('campanha', 'readwrite')
      tx.objectStore('campanha').put(envelope, 'principal')
      tx.oncomplete = () => { database.close(); resolve() }
      tx.onabort = () => { database.close(); reject(tx.error) }
    }
  }), encodeCampaign(state))
}
