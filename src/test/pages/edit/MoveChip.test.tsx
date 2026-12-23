import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MoveChip } from 'src/pages/edit/MoveChip'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { createBoardStore } from 'src/utils/board/createBoardStore'
import { renderUi } from 'src/test/render'

function renderChip({
  rank,
  san = 'e4',
  evalText,
  games,
  currentMove,
  repertoireMoves = new Set<string>(),
  onHoverSan = vi.fn(),
}: {
  rank?: number
  san?: string
  evalText?: string
  games?: number
  currentMove?: string
  repertoireMoves?: Set<string>
  onHoverSan?: (san: string | null) => void
} = {}) {
  const store = createBoardStore({ startSans: [] })

  renderUi(
    <BoardStoreProvider store={store}>
      <MoveChip
        rank={rank}
        san={san}
        evalText={evalText}
        games={games}
        currentMove={currentMove}
        repertoireMoves={repertoireMoves}
        onHoverSan={onHoverSan}
      />
    </BoardStoreProvider>,
  )

  return store
}

afterEach(() => {
  cleanup()
})

describe('MoveChip', () => {
  it('shows an engine chip with rank, eval, and games', () => {
    renderChip({ rank: 1, evalText: '+0.3', games: 1200 })

    expect(screen.getByRole('button', { name: '1. e4 +0.3 *1200' })).toBeInTheDocument()
  })

  it('shows a Lichess chip with eval and games', () => {
    renderChip({ evalText: '+0.3', games: 1200 })

    expect(screen.getByRole('button', { name: 'e4 +0.3 *1200' })).toBeInTheDocument()
  })

  it('plays the chip move on the board', async () => {
    const user = userEvent.setup()
    const store = renderChip({ games: 1200 })

    await user.click(screen.getByRole('button', { name: 'e4 *1200' }))

    expect(store.getState().sans).toEqual(['e4'])
  })

  it('highlights the current chain move', () => {
    renderChip({ currentMove: 'e4', games: 1200 })

    expect(screen.getByRole('button', { name: 'e4 *1200' })).toHaveClass('current-move')
  })
})
