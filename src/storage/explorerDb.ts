import type { CachedExplorerMove } from './local'
import { EXPLORER_STORE, openDb, requestToPromise, txDone } from './db'

export async function readExplorerMoves(key: string): Promise<CachedExplorerMove[] | undefined> {
  const db = await openDb()
  const tx = db.transaction(EXPLORER_STORE, 'readonly')
  const stored = await requestToPromise(tx.objectStore(EXPLORER_STORE).get(key))
  return stored as CachedExplorerMove[] | undefined
}

export async function writeExplorerMoves(key: string, moves: CachedExplorerMove[]): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(EXPLORER_STORE, 'readwrite')
  tx.objectStore(EXPLORER_STORE).put(moves, key)
  await txDone(tx)
}

export async function clearExplorerMoves(): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(EXPLORER_STORE, 'readwrite')
  tx.objectStore(EXPLORER_STORE).clear()
  await txDone(tx)
}
