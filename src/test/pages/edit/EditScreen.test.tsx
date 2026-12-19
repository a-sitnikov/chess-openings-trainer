import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
import type { SrsCard } from '../../../utils/srs/schedule'
import { clearAppStore } from '../../../utils/storage/db'
import { saveRepertoireTree } from '../../../utils/storage/local'

const { rankMoves, fetchMostPlayed } = vi.hoisted(() => ({
  rankMoves: vi.fn(async (_fen?: string, _multipv?: number): Promise<RankedMove[]> => []),
  fetchMostPlayed: vi.fn(async (_fen?: string, _signal?: AbortSignal): Promise<ExplorerMove[]> => []),
}))

vi.mock('../../../ui/Board', () => ({
  Board: ({
    onMove,
    arrows,
    arrowBrush,
    lastMove,
  }: {
    onMove?: (san: string) => void
    arrows?: Array<{ from: string; to: string }>
    arrowBrush?: string
    lastMove?: [string, string]
  }) => (
    <div>
      <div data-testid="edit-arrows">{JSON.stringify(arrows ?? [])}</div>
      <div data-testid="edit-arrow-brush">{arrowBrush ?? ''}</div>
      <div data-testid="edit-last-move">{JSON.stringify(lastMove ?? null)}</div>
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

async function persist(repertoire: Repertoire) {
  await saveRepertoireTree(repertoire)
  return repertoire
}

async function renderEdit(
  repertoire: Repertoire,
  props: {
    cards?: Record<string, SrsCard>
    initialSans?: string[]
    onSave?: (repertoire: Repertoire, cards: Record<string, SrsCard>) => void
  } = {},
) {
  await persist(repertoire)
  renderUi(
    <EditScreen
      repertoire={repertoire}
      cards={props.cards ?? {}}
      initialSans={props.initialSans}
      onSave={props.onSave ?? vi.fn()}
    />,
  )
  await screen.findByText("Queen's Gambit")
}

async function saveCurrentLine(user: ReturnType<typeof userEvent.setup>) {
  const add = screen.queryByRole('button', { name: 'Add line' })
  if (add) await user.click(add)
}

beforeEach(async () => {
  await clearAppStore()
})

afterEach(() => {
  cleanup()
  rankMoves.mockReset()
  fetchMostPlayed.mockReset()
  rankMoves.mockResolvedValue([])
  fetchMostPlayed.mockResolvedValue([])
})

describe('EditScreen', () => {
  it('shows the repertoire name as the first panel text', async () => {
    const repertoire = whiteRepertoire()

    await renderEdit(repertoire)

    const name = screen.getByText("Queen's Gambit")
    const start = screen.getByText('Start d4 d5 c4 · white')

    expect(name.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('opens on the given line instead of the start position', async () => {
    const repertoire = whiteRepertoire()

    await renderEdit(repertoire, { initialSans: ['e6', 'Nc3'] })

    expect(screen.getByText('e6')).toHaveClass('move-san')
    expect(screen.getByText('Nc3')).toHaveClass('move-san')
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['b1', 'c3']))
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })

  it('does not add the last position when save happens before a user move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    await renderEdit(repertoire, { onSave })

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

    await renderEdit(repertoire, { onSave })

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

    await renderEdit(repertoire, { onSave })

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

  it('disables Reset at the start position', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()

    await renderEdit(repertoire)

    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
  })

  it('highlights the last move on the board', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()

    await renderEdit(repertoire)

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['e7', 'e6']))

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
  })

  it('shows gray arrows for saved repertoire moves on the user turn', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])

    await renderEdit(repertoire)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'b1', to: 'c3' }]),
      )
    })
    expect(screen.getByTestId('edit-arrow-brush')).toHaveTextContent('gray')
  })

  it('shows a gray arrow while hovering a move chip', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    rankMoves.mockResolvedValue([{ san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' }])
    fetchMostPlayed.mockResolvedValue([{ san: 'c6', uci: 'c7c6', games: 1200 }])

    await renderEdit(repertoire)

    const engineChip = await screen.findByRole('button', { name: '1. e6 +0.2' })
    const lichessChip = await screen.findByRole('button', { name: 'c6 · 1200' })

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')

    await user.hover(engineChip)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
      JSON.stringify([{ from: 'e7', to: 'e6' }]),
    )
    expect(screen.getByTestId('edit-arrow-brush')).toHaveTextContent('gray')

    await user.unhover(engineChip)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')

    await user.hover(lichessChip)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
      JSON.stringify([{ from: 'c7', to: 'c6' }]),
    )

    await user.unhover(lichessChip)

    expect(screen.getByTestId('edit-arrows')).toHaveTextContent('[]')
  })

  it('hides repertoire arrows when the current position is not saved', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()

    await renderEdit(repertoire)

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

    await renderEdit(repertoire)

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
