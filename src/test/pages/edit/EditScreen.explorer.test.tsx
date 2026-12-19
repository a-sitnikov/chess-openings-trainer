import { cleanup, screen } from '@testing-library/react'
import { Chess } from 'chess.js'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EditScreen } from '../../../pages/edit/EditScreen'
import { renderUi } from '../../render'
import { positionKey } from '../../../utils/chess/position'
import { resetExplorerCache } from '../../../utils/explorer/lichess'
import { createRepertoire, startFen } from '../../../utils/repertoire/tree'
import { clearAppStore } from '../../../utils/storage/db'
import { clearExplorerMoves, writeExplorerMoves } from '../../../utils/storage/explorerDb'
import { saveRepertoireTree } from '../../../utils/storage/local'

vi.mock('../../../ui/Board', () => ({
  Board: () => <div data-testid="board" />,
}))

vi.mock('../../../utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'c2d5',
    rankMoves: async () => [],
  }),
}))

function whiteRepertoire() {
  return createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: ['d4', 'd5', 'c4'],
  })
}

beforeEach(async () => {
  await clearAppStore()
})

afterEach(async () => {
  cleanup()
  vi.unstubAllGlobals()
  resetExplorerCache()
  await clearExplorerMoves()
})

describe('EditScreen explorer moves', () => {
  it('shows Lichess moves on the first open', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            resolve({
              ok: true,
              json: async () => ({ moves: [{ uci: 'e7e6', san: 'e6', white: 12 }] }),
            })
          }, 40)
          init?.signal?.addEventListener(
            'abort',
            () => {
              clearTimeout(timer)
              reject(new DOMException('The operation was aborted.', 'AbortError'))
            },
            { once: true },
          )
        })
      }),
    )
    const repertoire = whiteRepertoire()
    await saveRepertoireTree(repertoire)

    renderUi(
      <StrictMode>
        <EditScreen repertoire={repertoire} cards={{}} onSave={vi.fn()} />
      </StrictMode>,
    )

    expect(await screen.findByRole('button', { name: 'e6 · 12' })).toBeInTheDocument()
  })

  it('shows cached Lichess moves on the first open', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('network should not be used for a cached position')
    })
    vi.stubGlobal('fetch', fetchMock)
    const repertoire = whiteRepertoire()
    await saveRepertoireTree(repertoire)
    await writeExplorerMoves(positionKey(startFen(repertoire)), [
      { uci: 'e7e6', san: 'e6', games: 44 },
    ])

    renderUi(
      <StrictMode>
        <EditScreen repertoire={repertoire} cards={{}} onSave={vi.fn()} />
      </StrictMode>,
    )

    expect(await screen.findByRole('button', { name: 'e6 · 44' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows cached Lichess moves when Edit opens on a train line', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('network should not be used for a cached position')
    })
    vi.stubGlobal('fetch', fetchMock)
    const repertoire = whiteRepertoire()
    await saveRepertoireTree(repertoire)
    const chess = new Chess(startFen(repertoire))
    chess.move('e6')
    await writeExplorerMoves(positionKey(chess.fen()), [{ uci: 'b1c3', san: 'Nc3', games: 90 }])

    renderUi(
      <StrictMode>
        <EditScreen
          repertoire={repertoire}
          cards={{}}
          initialSans={['e6']}
          onSave={vi.fn()}
        />
      </StrictMode>,
    )

    expect(await screen.findByRole('button', { name: 'Nc3 · 90' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
