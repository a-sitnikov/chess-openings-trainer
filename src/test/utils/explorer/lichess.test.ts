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

describe('lichess explorer abort', () => {
  afterEach(async () => {
    vi.unstubAllGlobals()
    resetExplorerCache()
    await clearExplorerMoves()
  })

  function hangingFetch() {
    return vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<{ ok: boolean; json: () => Promise<unknown> }>((_resolve, reject) => {
        const signal = init?.signal
        if (!signal) return
        const abort = () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'))
        }
        if (signal.aborted) {
          abort()
          return
        }
        signal.addEventListener('abort', abort, { once: true })
      })
    })
  }

  it('aborts the network request when the only caller aborts', async () => {
    const fetchMock = hangingFetch()
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()

    const pending = fetchMostPlayed(START, controller.signal)
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    controller.abort()

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
  })

  it('keeps the shared request alive when one of two callers aborts', async () => {
    let resolveFetch: ((value: { ok: boolean; json: () => Promise<unknown> }) => void) | undefined
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve, reject) => {
          const signal = init?.signal
          signal?.addEventListener(
            'abort',
            () => {
              reject(new DOMException('The operation was aborted.', 'AbortError'))
            },
            { once: true },
          )
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const firstController = new AbortController()
    const secondController = new AbortController()
    const first = fetchMostPlayed(START, firstController.signal)
    const second = fetchMostPlayed(START, secondController.signal)

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    firstController.abort()
    await expect(first).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(false)

    resolveFetch?.({
      ok: true,
      json: async () => ({ moves: [{ uci: 'e2e4', san: 'e4', white: 3 }] }),
    })

    await expect(second).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
  })

  it('does not cache a position after every caller aborts', async () => {
    const fetchMock = hangingFetch()
    vi.stubGlobal('fetch', fetchMock)
    const first = new AbortController()
    const second = new AbortController()

    const pendingFirst = fetchMostPlayed(START, first.signal)
    const pendingSecond = fetchMostPlayed(START, second.signal)
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    first.abort()
    second.abort()
    await expect(pendingFirst).rejects.toMatchObject({ name: 'AbortError' })
    await expect(pendingSecond).rejects.toMatchObject({ name: 'AbortError' })

    const retryFetch = mockExplorer([{ uci: 'e2e4', san: 'e4', white: 3 }])
    vi.stubGlobal('fetch', retryFetch)
    await expect(fetchMostPlayed(START)).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
    expect(retryFetch).toHaveBeenCalledTimes(1)
  })

  it('does not start a network request when the signal is already aborted', async () => {
    const fetchMock = mockExplorer([{ uci: 'e2e4', san: 'e4', white: 3 }])
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()
    controller.abort()

    await expect(fetchMostPlayed(START, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('starts a new request when a later caller fetches after the previous caller aborted', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve, reject) => {
        const signal = init?.signal
        const abort = () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'))
        }
        if (signal?.aborted) {
          abort()
          return
        }
        signal?.addEventListener('abort', abort, { once: true })
        if (fetchMock.mock.calls.length > 1) {
          resolve({
            ok: true,
            json: async () => ({ moves: [{ uci: 'e2e4', san: 'e4', white: 3 }] }),
          })
        }
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    const first = new AbortController()
    const pendingFirst = fetchMostPlayed(START, first.signal)
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    first.abort()
    const second = new AbortController()
    const pendingSecond = fetchMostPlayed(START, second.signal)

    await expect(pendingFirst).rejects.toMatchObject({ name: 'AbortError' })
    await expect(pendingSecond).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('returns cached moves when a later caller fetches after the previous caller aborted', async () => {
    const fetchMock = mockExplorer([{ uci: 'e2e4', san: 'e4', white: 3 }])
    vi.stubGlobal('fetch', fetchMock)

    await fetchMostPlayed(START)
    resetExplorerCache()

    const first = new AbortController()
    const pendingFirst = fetchMostPlayed(START, first.signal)
    first.abort()
    const pendingSecond = fetchMostPlayed(START)

    await expect(pendingFirst).rejects.toMatchObject({ name: 'AbortError' })
    await expect(pendingSecond).resolves.toEqual([{ uci: 'e2e4', san: 'e4', games: 3 }])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
