import { clearRepsStore, repsDb } from './repsDb'

export const EXPLORER_STORE = 'explorer-cache'
export const KV_STORE = 'kv'

export async function readKv<T>(key: string): Promise<T | undefined> {
  return (await repsDb.kv.get(key)) as T | undefined
}

export async function writeKv(key: string, value: unknown): Promise<void> {
  await repsDb.kv.put(value, key)
}

export async function deleteKv(key: string): Promise<void> {
  await repsDb.kv.delete(key)
}

export async function clearAppStore(): Promise<void> {
  await clearRepsStore()
}
