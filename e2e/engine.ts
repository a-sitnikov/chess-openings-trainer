import type { Page } from '@playwright/test'

export const E2E_ENGINE_SETTINGS = { depth: 2, moves: 2 }

export async function seedFastEngine(page: Page) {
  await page.goto('/')
  await page.getByRole('banner').waitFor()
  await page.evaluate(async (settings) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('openings-trainer')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('kv', 'readwrite')
        tx.objectStore('kv').put(settings, 'openings-trainer:engine')
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onerror = () => reject(tx.error)
      }
    })
  }, E2E_ENGINE_SETTINGS)
}
