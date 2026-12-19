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

interface InflightRequest {
  promise: Promise<ExplorerMove[]>
  controller: AbortController
  waiters: number
}

export function parseExplorerMoves(payload: ExplorerResponse): ExplorerMove[] {
  return (payload.moves ?? []).map((move) => ({
    uci: move.uci,
    san: move.san,
    games: (move.white ?? 0) + (move.draws ?? 0) + (move.black ?? 0),
  }))
}

const memoryCache = new Map<string, ExplorerMove[]>()
const inflight = new Map<string, InflightRequest>()

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

export function resetExplorerCache(): void {
  for (const entry of inflight.values()) {
    entry.controller.abort()
  }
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

async function requestMostPlayed(fen: string, signal: AbortSignal): Promise<ExplorerMove[]> {
  const query = `fen=${encodeURIComponent(fen)}&moves=12&topGames=0&recentGames=0`
  let response = await fetch(`https://explorer.lichess.ovh/masters?${query}`, { signal })
  if (!response.ok) {
    response = await fetch(`https://explorer.lichess.org/masters?${query}`, { signal })
  }
  if (!response.ok) {
    throw new Error(`Explorer request failed: ${response.status}`)
  }
  return parseExplorerMoves((await response.json()) as ExplorerResponse)
}

function startRequest(fen: string, key: string): InflightRequest {
  const controller = new AbortController()
  const entry: InflightRequest = {
    controller,
    waiters: 0,
    promise: Promise.resolve([]),
  }

  entry.promise = (async () => {
    const cached = await readCached(key)
    if (cached) return cached
    if (controller.signal.aborted) throw abortError()
    const moves = await requestMostPlayed(fen, controller.signal)
    await writeCached(key, moves)
    return moves
  })().finally(() => {
    if (inflight.get(key) === entry) inflight.delete(key)
  })

  inflight.set(key, entry)
  return entry
}

function waitForRequest(entry: InflightRequest, signal?: AbortSignal): Promise<ExplorerMove[]> {
  entry.waiters += 1

  return new Promise((resolve, reject) => {
    let settled = false

    const finish = (callback: () => void) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', onAbort)
      entry.waiters -= 1
      callback()
    }

    const onAbort = () => {
      finish(() => {
        if (entry.waiters <= 0) entry.controller.abort()
        reject(abortError())
      })
    }

    if (signal?.aborted) {
      onAbort()
      return
    }

    signal?.addEventListener('abort', onAbort, { once: true })

    entry.promise.then(
      (moves) => {
        finish(() => resolve(moves))
      },
      (error: unknown) => {
        finish(() => reject(error))
      },
    )
  })
}

export async function fetchMostPlayed(
  fen: string,
  signal?: AbortSignal,
): Promise<ExplorerMove[]> {
  if (signal?.aborted) throw abortError()

  const key = positionKey(fen)
  const memory = memoryCache.get(key)
  if (memory) return memory

  const existing = inflight.get(key)
  const pending =
    existing && !existing.controller.signal.aborted ? existing : startRequest(fen, key)
  return waitForRequest(pending, signal)
}
