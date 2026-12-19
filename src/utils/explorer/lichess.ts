import { readExplorerMoves, writeExplorerMoves } from '../storage/explorerDb'
import { positionKey } from '../chess/position'

export interface ExplorerMove {
  uci: string
  san: string
  games: number
}

interface ExplorerResponse {
  moves?: Array<{
    uci: string
    san: string
    white?: number
    draws?: number
    black?: number
  }>
}

export function parseExplorerMoves(payload: ExplorerResponse): ExplorerMove[] {
  return (payload.moves ?? []).map((move) => ({
    uci: move.uci,
    san: move.san,
    games: (move.white ?? 0) + (move.draws ?? 0) + (move.black ?? 0),
  }))
}

const memoryCache = new Map<string, ExplorerMove[]>()
const inflight = new Map<string, Promise<ExplorerMove[]>>()

export function resetExplorerCache(): void {
  memoryCache.clear()
  inflight.clear()
}

async function readCached(key: string): Promise<ExplorerMove[] | undefined> {
  const memory = memoryCache.get(key)
  if (memory) return memory
  const stored = await readExplorerMoves(key)
  if (!stored) return undefined
  memoryCache.set(key, stored)
  return stored
}

async function writeCached(key: string, moves: ExplorerMove[]): Promise<void> {
  memoryCache.set(key, moves)
  await writeExplorerMoves(key, moves)
}

async function requestMostPlayed(fen: string): Promise<ExplorerMove[]> {
  const query = `fen=${encodeURIComponent(fen)}&moves=12&topGames=0&recentGames=0`
  let response = await fetch(`https://explorer.lichess.ovh/masters?${query}`)
  if (!response.ok) {
    response = await fetch(`https://explorer.lichess.org/masters?${query}`)
  }
  if (!response.ok) {
    throw new Error(`Explorer request failed: ${response.status}`)
  }
  return parseExplorerMoves((await response.json()) as ExplorerResponse)
}

export async function fetchMostPlayed(fen: string): Promise<ExplorerMove[]> {
  const key = positionKey(fen)
  const memory = memoryCache.get(key)
  if (memory) return memory

  const pending = inflight.get(key)
  if (pending) return pending

  const request = (async () => {
    const cached = await readCached(key)
    if (cached) return cached
    const moves = await requestMostPlayed(fen)
    await writeCached(key, moves)
    return moves
  })().finally(() => {
    inflight.delete(key)
  })

  inflight.set(key, request)
  return request
}
