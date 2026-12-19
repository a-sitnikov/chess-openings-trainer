import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditScreen } from '../../../pages/edit/EditScreen'
import { renderUi } from '../../render'
import { positionKey } from '../../../utils/chess/position'
import type { RankedMove } from '../../../utils/engine/types'
import type { ExplorerMove } from '../../../utils/explorer/lichess'
import {
  acceptedMoves,
  createRepertoire,
  opponentMoves,
  saveLine,
  startKey,
} from '../../../utils/repertoire/tree'
import type { Repertoire } from '../../../utils/repertoire/types'

const { rankMoves, fetchMostPlayed } = vi.hoisted(() => ({
  rankMoves: vi.fn(async (_fen?: string, _multipv?: number): Promise<RankedMove[]> => []),
  fetchMostPlayed: vi.fn(async (_fen?: string, _signal?: AbortSignal): Promise<ExplorerMove[]> => []),
}))

vi.mock('../../../ui/Board', () => ({
  Board: ({
    onMove,
    arrows,
    arrowBrush,
  }: {
    onMove?: (san: string) => void
    arrows?: Array<{ from: string; to: string }>
    arrowBrush?: string
  }) => (
    <div>
      <div data-testid="edit-arrows">{JSON.stringify(arrows ?? [])}</div>
      <div data-testid="edit-arrow-brush">{arrowBrush ?? ''}</div>
      <button type="button" onClick={() => onMove?.('Bf5')}>
        play Bf5
      </button>
      <button type="button" onClick={() => onMove?.('cxd5')}>
        play cxd5
      </button>
      <button type="button" onClick={() => onMove?.('e6')}>
        play e6
      </button>
      <button type="button" onClick={() => onMove?.('Nc3')}>
        play Nc3
      </button>
      <button type="button" onClick={() => onMove?.('Nf6')}>
        play Nf6
      </button>
    </div>
  ),
}))

vi.mock('../../../utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'c2d5',
    rankMoves,
  }),
}))

vi.mock('../../../utils/explorer/lichess', () => ({
  fetchMostPlayed,
}))

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function whiteRepertoire() {
  return createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: ['d4', 'd5', 'c4'],
  })
}

async function saveCurrentLine(user: ReturnType<typeof userEvent.setup>) {
  const add = screen.queryByRole('button', { name: 'Add line' })
  if (add) await user.click(add)
}

afterEach(() => {
  cleanup()
  rankMoves.mockReset()
  fetchMostPlayed.mockReset()
  rankMoves.mockResolvedValue([])
  fetchMostPlayed.mockResolvedValue([])
})

describe('EditScreen', () => {
  it('does not add the last position when save happens before a user move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play Bf5' }))
    await saveCurrentLine(user)

    const saved = (onSave.mock.calls[0]?.[0] as Repertoire | undefined) ?? repertoire
    const afterBf5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'Bf5']))

    expect(opponentMoves(saved, startKey(saved))).not.toContain('Bf5')
    expect(saved.nodes[afterBf5]).toBeUndefined()
  })

  it('saves the line when the user move is last', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play Bf5' }))
    await user.click(screen.getByRole('button', { name: 'play cxd5' }))
    await user.click(screen.getByRole('button', { name: 'Add line' }))

    const saved = onSave.mock.calls[0]?.[0] as Repertoire
    const afterBf5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'Bf5']))

    expect(opponentMoves(saved, startKey(saved))).toContain('Bf5')
    expect(acceptedMoves(saved, afterBf5)).toEqual(['cxd5'])
  })

  it('drops a trailing opponent reply so the saved line ends with the user move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await user.click(screen.getByRole('button', { name: 'play Nf6' }))
    await saveCurrentLine(user)

    const saved = (onSave.mock.calls[0]?.[0] as Repertoire | undefined) ?? repertoire
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterNc3 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    const afterNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))

    expect(acceptedMoves(saved, afterE6)).toEqual(['Nc3'])
    expect(opponentMoves(saved, afterNc3)).not.toContain('Nf6')
    expect(saved.nodes[afterNf6]).toBeUndefined()
  })

  it('shows gray arrows for saved repertoire moves on the user turn', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={vi.fn()} />)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
      JSON.stringify([{ from: 'b1', to: 'c3' }]),
    )
    expect(screen.getByTestId('edit-arrow-brush')).toHaveTextContent('gray')
  })

  it('hides repertoire arrows when the current position is not saved', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')
  })

  it('highlights engine and Lichess moves that are already in the repertoire', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      return [
        { san: 'Nc3', uci: 'b1c3', rank: 1, evalText: '+0.3' },
        { san: 'Nf3', uci: 'g1f3', rank: 2, evalText: '+0.2' },
      ]
    })
    fetchMostPlayed.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', games: 1200 },
          { san: 'c6', uci: 'c7c6', games: 800 },
        ]
      }
      return [
        { san: 'Nc3', uci: 'b1c3', games: 900 },
        { san: 'Nf3', uci: 'g1f3', games: 400 },
      ]
    })

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={vi.fn()} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1. e6 +0.2' })).toHaveClass('repertoire-move')
    })
    expect(screen.getByRole('button', { name: '2. c6 +0.1' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'e6 · 1200' })).toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'c6 · 800' })).not.toHaveClass('repertoire-move')

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1. Nc3 +0.3' })).toHaveClass('repertoire-move')
    })
    expect(screen.getByRole('button', { name: '2. Nf3 +0.2' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'Nc3 · 900' })).toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'Nf3 · 400' })).not.toHaveClass('repertoire-move')
  })
})
