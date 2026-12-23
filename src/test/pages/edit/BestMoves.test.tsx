import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BestMoves } from 'src/pages/edit/BestMoves'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { createBoardStore } from 'src/utils/board/createBoardStore'
import type { EngineMove } from 'src/utils/engine/types'
import type { ExplorerMove } from 'src/utils/explorer/lichess'
import { createChain } from 'src/utils/repertoire/chains'
import { clearAppStore } from 'src/utils/storage/db'
import { renderUi } from 'src/test/render'

const { rankMoves, fetchMostPlayed } = vi.hoisted(() => ({
  rankMoves: vi.fn(async (_fen?: string, _multipv?: number, _depth?: number): Promise<EngineMove[]> => []),
  fetchMostPlayed: vi.fn(async (_fen?: string, _signal?: AbortSignal): Promise<ExplorerMove[]> => []),
}))

vi.mock('src/utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    rankMoves,
  }),
}))

vi.mock('src/utils/explorer/lichess', () => ({
  fetchMostPlayed,
}))

function renderBestMoves({
  line = [],
  chain = null,
  chains = chain ? [chain] : [],
  onHoverSan = vi.fn(),
}: {
  line?: string[]
  chain?: ReturnType<typeof createChain> | null
  chains?: ReturnType<typeof createChain>[]
  onHoverSan?: (san: string | null) => void
} = {}) {
  const store = createBoardStore({ startSans: [], line })

  renderUi(
    <BoardStoreProvider store={store}>
      <BestMoves chain={chain} chains={chains} onHoverSan={onHoverSan} />
    </BoardStoreProvider>,
  )

  return store
}

beforeEach(async () => {
  await clearAppStore()
  rankMoves.mockReset()
  fetchMostPlayed.mockReset()
  rankMoves.mockResolvedValue([
    { san: 'e4', uci: 'e2e4', rank: 1, evalText: '+0.3' },
    { san: 'd4', uci: 'd2d4', rank: 2, evalText: '+0.2' },
  ])
  fetchMostPlayed.mockResolvedValue([
    { san: 'e4', uci: 'e2e4', games: 1200 },
    { san: 'd4', uci: 'd2d4', games: 800 },
  ])
})

afterEach(() => {
  cleanup()
})

describe('BestMoves', () => {
  it('shows engine moves and Lichess moves under Best moves', async () => {
    renderBestMoves()

    expect(screen.getByText('Best moves')).toHaveStyle({ fontWeight: '700' })
    expect(screen.getByText('Stockfish')).toBeInTheDocument()
    expect(screen.getByText('Lichess')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '1. e4 +0.3 *1200' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2. d4 +0.2 *800' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'e4 +0.3 *1200' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'd4 +0.2 *800' })).toBeInTheDocument()
  })

  it('plays an engine move on the board', async () => {
    const user = userEvent.setup()
    const store = renderBestMoves()

    await user.click(await screen.findByRole('button', { name: '1. e4 +0.3 *1200' }))

    expect(store.getState().sans).toEqual(['e4'])
  })

  it('plays a Lichess move on the board', async () => {
    const user = userEvent.setup()
    const store = renderBestMoves()

    await user.click(await screen.findByRole('button', { name: 'd4 +0.2 *800' }))

    expect(store.getState().sans).toEqual(['d4'])
  })

  it('highlights the current chain move and other repertoire moves', async () => {
    const chain = createChain('rep', [], ['e4', 'e5'])
    const other = createChain('rep', [], ['d4', 'd5'])

    renderBestMoves({
      chain,
      chains: [chain, other],
    })

    expect(await screen.findByRole('button', { name: '1. e4 +0.3 *1200' })).toHaveClass('current-move')
    expect(screen.getByRole('button', { name: '2. d4 +0.2 *800' })).toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'e4 +0.3 *1200' })).toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'd4 +0.2 *800' })).toHaveClass('repertoire-move')
  })

  it('reports hover on engine and Lichess chips', async () => {
    const user = userEvent.setup()
    const onHoverSan = vi.fn()
    renderBestMoves({ onHoverSan })

    await user.hover(await screen.findByRole('button', { name: '1. e4 +0.3 *1200' }))
    expect(onHoverSan).toHaveBeenCalledWith('e4')

    await user.unhover(screen.getByRole('button', { name: '1. e4 +0.3 *1200' }))
    expect(onHoverSan).toHaveBeenCalledWith(null)

    await user.hover(screen.getByRole('button', { name: 'd4 +0.2 *800' }))
    expect(onHoverSan).toHaveBeenCalledWith('d4')
  })

  it('shows a loader while Lichess moves are loading', async () => {
    fetchMostPlayed.mockImplementation(() => new Promise(() => undefined))

    renderBestMoves()

    expect(await screen.findByLabelText('Loading Lichess moves')).toBeInTheDocument()
  })
})
