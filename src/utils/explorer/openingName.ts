import { positionKey } from '../chess/position'
import { readOpeningName, writeOpeningName } from '../storage/openingNamesDb'

interface OpeningNameResponse {
  opening?: {
    eco?: string
    name?: string
  } | null
}

const memoryCache = new Map<string, string | null>()

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

export function parseOpeningName(payload: OpeningNameResponse): string | null {
  const name = payload.opening?.name?.trim()
  return name ? name : null
}

export function resetOpeningNameCache(): void {
  memoryCache.clear()
}

async function requestOpeningName(fen: string, signal?: AbortSignal): Promise<string | null> {
  const query = `fen=${encodeURIComponent(fen)}&moves=10&topGames=0&recentGames=0`
  let response = await fetch(`https://explorer.lichess.ovh/masters?${query}`, { signal })
  if (!response.ok) {
    response = await fetch(`https://explorer.lichess.org/masters?${query}`, { signal })
  }
  if (!response.ok) {
    throw new Error(`Opening name request failed: ${response.status}`)
  }
  return parseOpeningName((await response.json()) as OpeningNameResponse)
}

export async function fetchOpeningName(fen: string, signal?: AbortSignal): Promise<string | null> {
  if (signal?.aborted) throw abortError()

  const key = positionKey(fen)
  if (memoryCache.has(key)) return memoryCache.get(key) ?? null

  const stored = await readOpeningName(key)
  if (stored !== undefined) {
    memoryCache.set(key, stored)
    return stored
  }

  if (signal?.aborted) throw abortError()
  const name = await requestOpeningName(fen, signal)
  memoryCache.set(key, name)
  await writeOpeningName(key, name)
  return name
}
