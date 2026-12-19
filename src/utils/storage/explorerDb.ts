import type { CachedExplorerMove } from './local'
import { repsDb } from './repsDb'

export async function readExplorerMoves(key: string): Promise<CachedExplorerMove[] | undefined> {
  const stored = await repsDb.explorerCache.get(key)
  return stored as CachedExplorerMove[] | undefined
}

export async function writeExplorerMoves(key: string, moves: CachedExplorerMove[]): Promise<void> {
  await repsDb.explorerCache.put(moves, key)
}

export async function clearExplorerMoves(): Promise<void> {
  await repsDb.explorerCache.clear()
}
