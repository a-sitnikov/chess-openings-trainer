import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearExplorerMoves } from '../../../utils/storage/explorerDb'
import { fetchMostPlayed, parseExplorerMoves, resetExplorerCache } from '../../../utils/explorer/lichess'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'

function mockExplorer(moves: Array<{ uci: string; san: string; white: number }>) {
  return vi.fn(async () => ({
    ok: true,
    json: async () => ({ moves }),
  }))
}

describe('lichess explorer', () => {
  it('parses most-played moves and game counts', () => {
    const moves = parseExplorerMoves({
      moves: [
        { uci: 'e7e6', san: 'e6', white: 10, draws: 5, black: 7 },
        { uci: 'c7c6', san: 'c6', white: 4, draws: 2, black: 3 },
      ],
    })

    expect(moves).toEqual([
      { uci: 'e7e6', san: 'e6', games: 22 },
      { uci: 'c7c6', san: 'c6', games: 9 },
    ])
  })
})

describe('lichess explorer cache', () => {
  afterEach(async () => {
    vi.unstubAllGlobals()
    resetExplorerCache()
    await clearExplorerMoves()
  })

  it('shares one network request when the same position is fetched twice at once', async () => {
    let resolveFetch: ((value: { ok: boolean; json: () => Promise<unknown> }) => void) | undefined
    const fetchMock = vi.fn(
      () =>
        new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => {
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const first = fetchMostPlayed(START)
    const second = fetchMostPlayed(START)
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    resolveFetch?.({
      ok: true,
      json: async () => ({ moves: [{ uci: 'e2e4', san: 'e4', white: 3 }] }),
    })

    await expect(first).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
    await expect(second).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
  })

  it('returns a saved position without another network request', async () => {
    const fetchMock = mockExplorer([{ uci: 'e2e4', san: 'e4', white: 4 }])
    vi.stubGlobal('fetch', fetchMock)

    await fetchMostPlayed(AFTER_E4)
    await fetchMostPlayed(AFTER_E4)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reuses IndexedDB after the in-memory cache is cleared', async () => {
    const fetchMock = mockExplorer([{ uci: 'd2d4', san: 'd4', white: 5 }])
    vi.stubGlobal('fetch', fetchMock)

    await fetchMostPlayed(START)
    resetExplorerCache()
    const moves = await fetchMostPlayed(START)

    expect(moves).toEqual([{ uci: 'd2d4', san: 'd4', games: 5 }])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
