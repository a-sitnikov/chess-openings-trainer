import { Chess } from 'chess.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { positionKey } from 'src/utils/chess/position'
import {
  fetchOpeningName,
  parseOpeningName,
  resetOpeningNameCache,
} from 'src/utils/explorer/openingName'
import { clearOpeningNames, readOpeningName } from 'src/utils/storage/openingNamesDb'

const AFTER_D4 = (() => {
  const chess = new Chess()
  chess.move('d4')
  return chess.fen()
})()

afterEach(async () => {
  vi.unstubAllGlobals()
  resetOpeningNameCache()
  await clearOpeningNames()
})

describe('opening name parser', () => {
  it('reads the current position name and ignores eco', () => {
    expect(parseOpeningName({ opening: { eco: 'A40', name: "Queen's Pawn Game" } })).toBe(
      "Queen's Pawn Game",
    )
    expect(parseOpeningName({ opening: null })).toBeNull()
    expect(parseOpeningName({})).toBeNull()
  })
})

describe('opening name cache', () => {
  it('fetches the current opening name and stores it by fen', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({
      ok: true,
      json: async () => ({ opening: { eco: 'A40', name: "Queen's Pawn Game" } }),
    }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchOpeningName(AFTER_D4)).resolves.toBe("Queen's Pawn Game")
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('moves=10')
    expect(await readOpeningName(positionKey(AFTER_D4))).toBe("Queen's Pawn Game")
  })

  it('returns a cached name without another network request', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ opening: { eco: 'A40', name: "Queen's Pawn Game" } }),
    }))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOpeningName(AFTER_D4)
    resetOpeningNameCache()
    await expect(fetchOpeningName(AFTER_D4)).resolves.toBe("Queen's Pawn Game")
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('caches a missing opening name and does not fetch again', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ opening: null }),
    }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchOpeningName(AFTER_D4)).resolves.toBeNull()
    resetOpeningNameCache()
    await expect(fetchOpeningName(AFTER_D4)).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(await readOpeningName(positionKey(AFTER_D4))).toBeNull()
  })

  it('aborts the network request when the caller aborts', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<{ ok: boolean; json: () => Promise<unknown> }>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          },
          { once: true },
        )
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()
    const pending = fetchOpeningName(AFTER_D4, controller.signal)

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
    controller.abort()

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })
})
