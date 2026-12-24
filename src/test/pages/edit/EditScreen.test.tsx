import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EditScreen } from 'src/pages/edit/EditScreen'
import { renderUi } from 'src/test/render'
import type { EngineMove } from 'src/utils/engine/types'
import type { ExplorerMove } from 'src/utils/explorer/lichess'
import { createChain } from 'src/utils/repertoire/chains'
import { createRepertoire } from 'src/utils/repertoire/chains'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { saveEngineSettings } from 'src/utils/engine/settings'
import { createCard, type SrsCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import { getRepertoire, listChains, putChain, putRepertoire } from 'src/utils/storage/local'

const { rankMoves, fetchMostPlayed } = vi.hoisted(() => ({
  rankMoves: vi.fn(async (_fen?: string, _multipv?: number, _depth?: number): Promise<EngineMove[]> => []),
  fetchMostPlayed: vi.fn(async (_fen?: string, _signal?: AbortSignal): Promise<ExplorerMove[]> => []),
}))

vi.mock('src/ui/Board', () => ({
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
    <div data-testid="edit-board">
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
      <button type="button" onClick={() => onMove?.('c6')}>
        play c6
      </button>
      <button type="button" onClick={() => onMove?.('Nc3')}>
        play Nc3
      </button>
      <button type="button" onClick={() => onMove?.('Nf3')}>
        play Nf3
      </button>
      <button type="button" onClick={() => onMove?.('Nf6')}>
        play Nf6
      </button>
      <button type="button" onClick={() => onMove?.('Nc6')}>
        play Nc6
      </button>
    </div>
  ),
}))

vi.mock('src/utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'c2d5',
    rankMoves,
  }),
}))

vi.mock('src/utils/explorer/lichess', () => ({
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

async function persistDeck(repertoire: RepertoireMeta, lines: string[][] = []) {
  await putRepertoire(repertoire)
  const chains = []
  for (const sans of lines) {
    const chain = createChain(repertoire.id, repertoire.startSans, sans)
    await putChain(chain)
    chains.push(chain)
  }
  return chains
}

function editLine() {
  return within(document.querySelector('.edit-line') as HTMLElement)
}

async function backToStart(user: ReturnType<typeof userEvent.setup>) {
  while (!screen.getByRole('button', { name: 'Back' }).hasAttribute('disabled')) {
    await user.click(screen.getByRole('button', { name: 'Back' }))
  }
}

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}

async function renderEdit(
  repertoire: RepertoireMeta,
  props: {
    cards?: Record<string, SrsCard>
    initialSans?: string[]
    startAtRoot?: boolean
    onSave?: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
  } = {},
) {
  renderUi(
    <EditScreen
      repertoire={repertoire}
      cards={props.cards ?? {}}
      initialSans={props.initialSans}
      startAtRoot={props.startAtRoot}
      onSave={props.onSave ?? vi.fn()}
    />,
  )
  await screen.findByText("Queen's Gambit")
}

beforeEach(async () => {
  mockMatchMedia(false)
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
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    const name = screen.getByText("Queen's Gambit")
    const bestMoves = screen.getByText('Best moves')

    expect(name.closest('.side-panel')).toContainElement(name)
    expect(bestMoves.closest('.side-panel')).toContainElement(bestMoves)
    expect(name.compareDocumentPosition(bestMoves) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('ranks moves with the default engine depth and move count', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    await waitFor(() => {
      expect(rankMoves).toHaveBeenCalledWith(fenAfter(repertoire.startSans), 5, 12)
    })
  })

  it('ranks moves with saved engine depth and move count', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)
    await saveEngineSettings({ depth: 16, moves: 3 })

    await renderEdit(repertoire)

    await waitFor(() => {
      expect(rankMoves).toHaveBeenCalledWith(fenAfter(repertoire.startSans), 3, 16)
    })
  })

  it('puts the repertoire name above the board on a narrow screen', async () => {
    mockMatchMedia(true)
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    const name = screen.getByText("Queen's Gambit")
    const board = screen.getByTestId('edit-board')
    const bestMoves = screen.getByText('Best moves')
    expect(name.closest('.side-panel')).toBeNull()
    expect(bestMoves.closest('.side-panel')).toBeNull()
    expect(screen.getByRole('button', { name: 'Back' }).closest('.side-panel')).toBeNull()
    expect(document.querySelector('.side-panel')).toBeNull()
    expect(name.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(board.compareDocumentPosition(bestMoves) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getAllByText("Queen's Gambit")).toHaveLength(1)
    expect(document.querySelector('.edit-layout')).toContainElement(
      screen.getByRole('button', { name: 'Back' }).closest('.edit-actions'),
    )
    expect(screen.getByRole('button', { name: 'Back' }).closest('.edit-body')).toBeNull()
  })

  it('turns the repertoire name into an input with an apply button', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))

    const apply = screen.getByRole('button', { name: 'Apply' })
    const reset = screen.getByRole('button', { name: 'Reset name' })

    expect(screen.getByLabelText('Name')).toHaveValue("Queen's Gambit")
    expect(apply).toHaveTextContent('✓')
    expect(apply.compareDocumentPosition(reset) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: "Queen's Gambit" })).not.toBeInTheDocument()
  })

  it('resets the name editor when clicking outside without a name change', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.click(screen.getByText('Best moves'))

    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('keeps the name editor open when clicking outside after the name changes', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByText('Best moves'))

    expect(screen.getByLabelText('Name')).toHaveValue('Slav Defense')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('resets the edited name from the reset button', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Reset name' }))

    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('applies a new repertoire name from the input', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByRole('button', { name: 'Slav Defense' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).toHaveBeenCalledWith(
      { ...repertoire, name: 'Slav Defense' },
      {},
    )
  })

  it('keeps the name input open when Apply is clicked with an empty name', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })
    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows Best moves as a bold title', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    const title = screen.getByText('Best moves')
    const name = screen.getByText("Queen's Gambit")

    expect(title).toHaveStyle({ fontWeight: '700' })
    expect(title).not.toHaveAttribute('data-size', 'sm')
    expect(getComputedStyle(title).color).toBe(getComputedStyle(name).color)
    expect(getComputedStyle(title).fontSize).toBe(getComputedStyle(name).fontSize)
  })

  it('shows an error screen when the line has an illegal move', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    renderUi(
      <EditScreen
        repertoire={repertoire}
        cards={{}}
        initialSans={['e4']}
        onSave={vi.fn()}
      />,
    )

    expect(await screen.findByText('Illegal move in line')).toBeInTheDocument()
    expect(screen.getByText('e4')).toBeInTheDocument()
    expect(screen.queryByText("Queen's Gambit")).not.toBeInTheDocument()
  })

  it('starts at the initial position when the deck has no chains', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
    expect(screen.getByRole('button', { name: 'Create new' })).toBeDisabled()
  })

  it('creates the first chain and stays on it', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    await persistDeck(repertoire)

    await renderEdit(repertoire, { onSave })

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await user.click(screen.getByRole('button', { name: 'Create new' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(1)
      expect(stored[0]?.sans).toBe('e6 Nc3 ')
      expect(stored[0]?.lastFen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
      expect((await getRepertoire(repertoire.id))?.total).toBe(1)
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
    expect(onSave).toHaveBeenCalled()
  })

  it('opens the due chain at its last move', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire)

    expect(editLine().getByText('d4')).toHaveClass('move-san-start')
    expect(editLine().getByText('d5')).toHaveClass('move-san-start')
    expect(editLine().getByText('c4')).toHaveClass('move-san-start')
    expect(editLine().getByText('e6')).toHaveClass('move-san')
    expect(editLine().getByText('Nc3')).toHaveClass('move-san')
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['b1', 'c3']))
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('opens a prefix line after that move', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6']])

    await renderEdit(repertoire, { initialSans: ['e6', 'Nc3'] })

    expect(editLine().getByText('Nc3')).toHaveClass('move-san')
    expect(editLine().getByText('Nf6')).toHaveClass('move-san-unplayed')
    expect(screen.getByRole('button', { name: 'Forward' })).toBeEnabled()
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['b1', 'c3']))
  })

  it('opens an unmatched line at that move', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire, { initialSans: ['c6'] })

    expect(editLine().getByText('c6')).toHaveClass('move-san')
    expect(editLine().queryByText('e6')).not.toBeInTheDocument()
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c7', 'c6']))
  })

  it('opens the start position when asked for the root line', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire, { startAtRoot: true })

    expect(editLine().getByText('c4')).toHaveClass('move-san-start')
    expect(editLine().getByText('e6')).toHaveClass('move-san-unplayed')
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
  })

  it('goes one move back on the chain opened from View', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [opened, other] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['e6', 'Nc3'],
    ])

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [opened!.sans]: { ...createCard(opened!.sans, 0), rank: 1 },
        [other!.sans]: { ...createCard(other!.sans, 0), rank: 5 },
      },
    })

    expect(editLine().getByText('Nf6')).toHaveClass('move-san')

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(editLine().getByText('e6')).toHaveClass('move-san')
    expect(editLine().getByText('Nc3')).toHaveClass('move-san')
    expect(editLine().getByText('Nf6')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g8', to: 'f6' }]),
      )
    })
  })

  it('goes one move back on the chain switched from another best move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['c6', 'Nf3', 'Bf5'],
    ])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      return []
    })

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'c8', to: 'f5' }]),
      )
    })

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(editLine().getByText('c6')).toHaveClass('move-san')
    expect(editLine().getByText('Nf3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g1', to: 'f3' }]),
      )
    })
    expect(screen.getByTestId('edit-arrows')).not.toHaveTextContent('f8')
  })

  it('goes one move back on a branching chain opened from View', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [opened, other] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['c6', 'Nf3', 'Bf5'],
    ])

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [opened!.sans]: { ...createCard(opened!.sans, 0), rank: 1 },
        [other!.sans]: { ...createCard(other!.sans, 0), rank: 5 },
      },
    })

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(editLine().getByText('Nf6')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g8', to: 'f6' }]),
      )
    })
    expect(screen.getByTestId('edit-arrows')).not.toHaveTextContent('f5')
  })

  it('updates the chain when the line extends past the last move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire)

    await user.click(screen.getByRole('button', { name: 'play Nf6' }))
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(1)
      expect(stored[0]?.sans).toBe('e6 Nc3 Nf6 ')
      expect(stored.find((item) => item.sans === chain?.sans)).toBeUndefined()
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('updates the chain when the last move changes', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire)

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      expect((await listChains(repertoire.id))[0]?.sans).toBe('e6 Nf3 ')
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('resets progress when the chain is updated', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire, {
      onSave,
      cards: {
        [chain!.sans]: { ...createCard(chain!.sans, 0), rank: 4, reps: 3 },
      },
    })

    await user.click(screen.getByRole('button', { name: 'play Nf6' }))
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalled()
    })
    const savedCards = onSave.mock.calls.at(-1)?.[1] as Record<string, SrsCard>
    expect(savedCards[chain!.sans]).toBeUndefined()
    expect(savedCards['e6 Nc3 Nf6 ']?.rank).toBe(0)
    expect(savedCards['e6 Nc3 Nf6 ']?.reps).toBe(0)
  })

  it('updates the chain when a middle move on my turn changes', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6']])

    await renderEdit(repertoire)

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    expect(screen.getByRole('button', { name: 'Update' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(1)
      expect(stored[0]?.sans).toBe('e6 Nf3 ')
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
    expect(editLine().getByText('Nf3')).toHaveClass('move-san')
  })

  it('creates a new chain when a middle opponent move changes', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [original] = await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6']])

    await renderEdit(repertoire)

    await backToStart(user)
    await user.click(screen.getByRole('button', { name: 'play c6' }))
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    expect(screen.getByRole('button', { name: 'Create new' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Create new' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(2)
      expect(stored.find((chain) => chain.sans === original?.sans)?.sans).toBe('e6 Nc3 Nf6 ')
      expect(stored.find((chain) => chain.sans !== original?.sans)?.sans).toBe('c6 Nc3 ')
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('keeps only one of my moves when another chain shares the old move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['e6', 'Nc3', 'Nc6'],
    ])

    await renderEdit(repertoire, { initialSans: ['e6', 'Nc3', 'Nf6'] })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored.map((chain) => chain.sans).sort()).toEqual(['e6 Nf3 '])
    })
  })

  it('drops the old chain continuation after leaving the chain', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6']])

    await renderEdit(repertoire, { initialSans: ['e6', 'Nc3', 'Nf6'] })
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))

    expect(editLine().getByText('Nf3')).toHaveClass('move-san')
    expect(editLine().queryByText('Nc3')).not.toBeInTheDocument()
    expect(editLine().queryByText('Nf6')).not.toBeInTheDocument()
    expect(editLine().getByText('c4')).toHaveClass('move-san-start')
  })

  it('has no Reset button and Back reaches the start position', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await backToStart(user)

    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
  })

  it('highlights the last move on the board', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)

    await renderEdit(repertoire)

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['e7', 'e6']))

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c2', 'c4']))
  })

  it('shows gray arrows for the next chain move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire)

    await user.click(screen.getByRole('button', { name: 'Back' }))

    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'b1', to: 'c3' }]),
      )
    })
    expect(screen.getByTestId('edit-arrow-brush')).toHaveTextContent('gray')
  })

  it('shows an arrow only for the current chain move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first] = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nf3'],
    ])

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
      },
    })
    await backToStart(user)

    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'e7', to: 'e6' }]),
      )
    })
    expect(screen.getByTestId('edit-arrows')).not.toHaveTextContent('c7')
    expect(screen.getByTestId('edit-arrow-brush')).toHaveTextContent('gray')
  })

  it('shows a gray arrow while hovering a move chip', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)
    rankMoves.mockResolvedValue([{ san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' }])
    fetchMostPlayed.mockResolvedValue([{ san: 'c6', uci: 'c7c6', games: 1200 }])

    await renderEdit(repertoire)

    const engineChip = await screen.findByRole('button', { name: '1. e6 +0.2' })
    const lichessChip = await screen.findByRole('button', { name: 'c6 *1200' })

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

  it('highlights engine and Lichess moves that continue a saved chain', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])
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
    await backToStart(user)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1. e6 +0.2 *1200' })).toHaveClass('current-move')
    })
    expect(screen.getByRole('button', { name: '1. e6 +0.2 *1200' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: '2. c6 +0.1 *800' })).not.toHaveClass('current-move')
    expect(screen.getByRole('button', { name: '2. c6 +0.1 *800' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'e6 +0.2 *1200' })).toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'c6 +0.1 *800' })).not.toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'c6 +0.1 *800' })).not.toHaveClass('repertoire-move')

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1. Nc3 +0.3 *900' })).toHaveClass('current-move')
    })
    expect(screen.getByRole('button', { name: '1. Nc3 +0.3 *900' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: '2. Nf3 +0.2 *400' })).not.toHaveClass('current-move')
    expect(screen.getByRole('button', { name: '2. Nf3 +0.2 *400' })).not.toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: 'Nc3 +0.3 *900' })).toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'Nf3 +0.2 *400' })).not.toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'Nf3 +0.2 *400' })).not.toHaveClass('repertoire-move')
  })

  it('highlights the current chain move light green and other chain moves gray', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first] = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nf3'],
    ])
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

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
      },
    })
    await backToStart(user)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1. e6 +0.2 *1200' })).toHaveClass('current-move')
    })
    expect(screen.getByRole('button', { name: '2. c6 +0.1 *800' })).toHaveClass('repertoire-move')
    expect(screen.getByRole('button', { name: '2. c6 +0.1 *800' })).not.toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'e6 +0.2 *1200' })).toHaveClass('current-move')
    expect(screen.getByRole('button', { name: 'c6 +0.1 *800' })).toHaveClass('repertoire-move')
    expect(editLine().getByText('c4')).not.toHaveClass('current-move')
  })

  it('does not highlight the current move in the move line', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [['e6', 'Nc3']])

    await renderEdit(repertoire)

    expect(editLine().getByText('Nc3')).not.toHaveClass('current-move')

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(editLine().getByText('e6')).not.toHaveClass('current-move')
    expect(editLine().getByText('Nc3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Nc3')).not.toHaveClass('current-move')
  })

  it('switches to the existing chain when a saved trainer move is played', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nf3'],
    ])

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()

    await backToStart(user)
    await user.click(screen.getByRole('button', { name: 'play c6' }))

    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g1', to: 'f3' }]),
      )
    })
    expect(screen.getByRole('button', { name: 'Update' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'play Nf3' }))

    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('does not create a duplicate when the line already exists as a chain', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nf3'],
    ])

    await renderEdit(repertoire, { initialSans: ['e6', 'Nc3'] })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('button', { name: 'play c6' }))
    await user.click(screen.getByRole('button', { name: 'play Nf3' }))

    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Create new' })).not.toBeInTheDocument()
    expect(await listChains(repertoire.id)).toHaveLength(2)
  })

  it('switches to the other chain from its best move and keeps the position', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['c6', 'Nf3', 'Bf5'],
    ])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      return []
    })

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))

    expect(editLine().getByText('c6')).toHaveClass('move-san')
    expect(editLine().getByText('Nf3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['c7', 'c6']))
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g1', to: 'f3' }]),
      )
    })
  })

  it('enables Forward after a move switches to a chain with unplayed moves', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['c6', 'Nf3', 'Bf5'],
    ])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      return []
    })

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))

    expect(editLine().getByText('Nf3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Forward' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Forward' }))

    expect(editLine().getByText('Nf3')).toHaveClass('move-san')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')
    expect(screen.getByTestId('edit-last-move')).toHaveTextContent(JSON.stringify(['g1', 'f3']))
    expect(screen.getByRole('button', { name: 'Forward' })).toBeEnabled()
  })

  it('keeps switching chains from other best moves without jumping to the end', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['c6', 'Nf3', 'Bf5'],
    ])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      return []
    })

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3', 'Nf6'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g1', to: 'f3' }]),
      )
    })
    expect(editLine().getByText('c6')).toHaveClass('move-san')
    expect(editLine().getByText('Nf3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '1. e6 +0.2' }))
    expect(editLine().getByText('e6')).toHaveClass('move-san')
    expect(editLine().getByText('Nc3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Nf6')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'b1', to: 'c3' }]),
      )
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))
    expect(editLine().getByText('c6')).toHaveClass('move-san')
    expect(editLine().getByText('Nf3')).toHaveClass('move-san-unplayed')
    expect(editLine().getByText('Bf5')).toHaveClass('move-san-unplayed')
    await waitFor(() => {
      expect(screen.getByTestId('edit-arrows')).toHaveTextContent(
        JSON.stringify([{ from: 'g1', to: 'f3' }]),
      )
    })
  })

  it('edits the switched chain after clicking its best move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const [first, second] = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nf3'],
    ])
    rankMoves.mockImplementation(async (fen = '') => {
      const chess = new Chess(fen)
      if (chess.turn() === 'b') {
        return [
          { san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' },
          { san: 'c6', uci: 'c7c6', rank: 2, evalText: '+0.1' },
        ]
      }
      if (chess.turn() === 'w') {
        return [{ san: 'Nc3', uci: 'b1c3', rank: 1, evalText: '+0.3' }]
      }
      return []
    })

    await renderEdit(repertoire, {
      initialSans: ['e6', 'Nc3'],
      cards: {
        [first!.sans]: { ...createCard(first!.sans, 0), rank: 1 },
        [second!.sans]: { ...createCard(second!.sans, 0), rank: 5 },
      },
    })

    await backToStart(user)
    await user.click(await screen.findByRole('button', { name: '2. c6 +0.1' }))
    await user.click(await screen.findByRole('button', { name: '1. Nc3 +0.3' }))
    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored.find((chain) => chain.sans === first?.sans)?.sans).toBe('e6 Nc3 ')
      expect(stored.find((chain) => chain.sans === 'c6 Nc3 ')?.sans).toBe('c6 Nc3 ')
    })
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('shows evaluation and player count on best moves as separate info', async () => {
    const repertoire = whiteRepertoire()
    await persistDeck(repertoire)
    rankMoves.mockResolvedValue([{ san: 'e6', uci: 'e7e6', rank: 1, evalText: '+0.2' }])
    fetchMostPlayed.mockResolvedValue([{ san: 'e6', uci: 'e7e6', games: 1200 }])

    await renderEdit(repertoire)

    const engineChip = await screen.findByRole('button', { name: '1. e6 +0.2 *1200' })
    const lichessChip = await screen.findByRole('button', { name: 'e6 +0.2 *1200' })
    const engineChipBody = engineChip.querySelector('.move-chip')
    const lichessChipBody = lichessChip.querySelector('.move-chip')
    const engineInfo = engineChip.querySelectorAll('.move-chip-info')
    const lichessInfo = lichessChip.querySelectorAll('.move-chip-info')

    expect(engineChipBody).not.toBeNull()
    expect(lichessChipBody).not.toBeNull()
    expect(engineChipBody?.textContent).toBe('1.e6+0.2*1200')
    expect(lichessChipBody?.textContent).toBe('e6+0.2*1200')
    expect([...engineChipBody!.children].map((node) => node.textContent)).toEqual([
      '1.',
      'e6',
      '+0.2',
      '*1200',
    ])
    expect([...lichessChipBody!.children].map((node) => node.textContent)).toEqual([
      'e6',
      '+0.2',
      '*1200',
    ])
    expect([...engineInfo].map((node) => node.textContent)).toEqual(['+0.2', '*1200'])
    expect([...lichessInfo].map((node) => node.textContent)).toEqual(['+0.2', '*1200'])
  })
})
