const DB_NAME = 'openings-trainer'
export const EXPLORER_STORE = 'explorer-cache'
export const KV_STORE = 'kv'
const VERSION = 2

let dbPromise: Promise<IDBDatabase> | null = null

export function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(EXPLORER_STORE)) db.createObjectStore(EXPLORER_STORE)
        if (!db.objectStoreNames.contains(KV_STORE)) db.createObjectStore(KV_STORE)
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'))
    })
  }
  return dbPromise
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

export function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
  })
}

export async function readKv<T>(key: string): Promise<T | undefined> {
  const db = await openDb()
  const tx = db.transaction(KV_STORE, 'readonly')
  return (await requestToPromise(tx.objectStore(KV_STORE).get(key))) as T | undefined
}

export async function writeKv(key: string, value: unknown): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(KV_STORE, 'readwrite')
  tx.objectStore(KV_STORE).put(value, key)
  await txDone(tx)
}

export async function clearAppStore(): Promise<void> {
  const db = await openDb()
  const tx = db.transaction([KV_STORE, EXPLORER_STORE], 'readwrite')
  tx.objectStore(KV_STORE).clear()
  tx.objectStore(EXPLORER_STORE).clear()
  await txDone(tx)
}
