import { StrictMode } from 'react'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrainScreen } from 'src/pages/train/TrainScreen'
import { renderUi } from 'src/test/render'
import { createChain, startFen } from 'src/utils/repertoire/chains'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { createCard, type SrsCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import { putChain, putRepertoire, type TrainerStats } from 'src/utils/storage/local'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { TRAINER_START_DELAY_MS, TRAINER_WRONG_REVERT_MS } from 'src/utils/trainer/delays'
import { Chess } from 'chess.js'

vi.mock('src/ui/Board', () => ({
  Board: ({
    fen,
    onMove,
    successSquare,
    successTone,
    failSquare,
    lastMove,
    movableColor,
  }: {
    fen: string
    onMove?: (san: string) => void
    successSquare?: string
    successTone?: string
    failSquare?: string
    lastMove?: [string, string]
    movableColor?: string
  }) => (
    <div>
      <div data-testid="train-fen">{fen}</div>
      <div data-testid="success-square">{successSquare ?? ''}</div>
      <div data-testid="success-tone">{successTone ?? ''}</div>
      <div data-testid="fail-square">{failSquare ?? ''}</div>
      <div data-testid="last-move">{lastMove?.join('') ?? ''}</div>
      <div data-testid="movable-color">{movableColor ?? ''}</div>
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
    </div>
  ),
}))

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

beforeEach(async () => {
  mockMatchMedia(false)
  await clearAppStore()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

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

describe('TrainScreen', () => {
  it('plays the opponent reply and waits for the user move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })
    expect(screen.queryByText('Your move')).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByTestId('movable-color')).toHaveTextContent('white')
    expect(screen.getByText('Your move')).toBeInTheDocument()
    expect(screen.getByTestId('last-move')).toHaveTextContent('e7e6')

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
    expect(screen.getByTestId('success-tone')).toHaveTextContent('green')
  })

  it('holds a correct move before the opponent reply', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6', 'Nf3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    expect(screen.getByText('Best move! Keep going…')).toBeInTheDocument()
    expect(screen.getByTestId('train-fen')).toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    )
    expect(screen.getByTestId('last-move')).toHaveTextContent('b1c3')
    expect(screen.getByTestId('success-square')).toHaveTextContent('')
    expect(screen.getByText('Nc3')).toHaveClass('move-san')
    expect(screen.queryByText('Nf6')).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(
        fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']),
      )
    })
    expect(screen.getByText('Your move')).toBeInTheDocument()
    expect(screen.getByTestId('last-move')).toHaveTextContent('g8f6')
    expect(screen.getByText('Nf6')).toHaveClass('move-san')
  })

  it('shows a wrong move, then reverts it without adding it to the line', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    expect(screen.getByText("That's not the move!")).toBeInTheDocument()
    expect(screen.getByTestId('train-fen')).toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nf3']),
    )
    expect(screen.getByTestId('fail-square')).toHaveTextContent('f3')
    expect(screen.getByTestId('last-move')).toHaveTextContent('g1f3')
    expect(screen.queryByText('Nf3')).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByText("That's not the move!")).toBeInTheDocument()
    expect(screen.getByTestId('fail-square')).toHaveTextContent('')
    expect(screen.getByTestId('last-move')).toHaveTextContent('e7e6')
    expect(screen.queryByText('Nf3')).not.toBeInTheDocument()
  })

  it('keeps the final board and shows the success icon after a chain is complete', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByTestId('success-square')).toHaveTextContent('')

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
    expect(screen.getByTestId('success-tone')).toHaveTextContent('green')
    expect(screen.getByTestId('train-fen')).toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    )
  })

  it('shows a gray success icon after a line with mistakes', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
    expect(screen.getByTestId('success-tone')).toHaveTextContent('gray')
  })

  it('starts the next chain from the opening', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const chains = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nc3'],
    ])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{
          [chains[0]!.sans]: createCard(chains[0]!.sans, 0),
          [chains[1]!.sans]: createCard(chains[1]!.sans, 0),
        }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect([
        fenAfter(['d4', 'd5', 'c4', 'e6']),
        fenAfter(['d4', 'd5', 'c4', 'c6']),
      ]).toContain(screen.getByTestId('train-fen').textContent)
    })

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square').textContent).toBe('c3')
    })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    await waitFor(() => {
      expect([
        fenAfter(['d4', 'd5', 'c4', 'e6']),
        fenAfter(['d4', 'd5', 'c4', 'c6']),
      ]).toContain(screen.getByTestId('train-fen').textContent)
    })
    expect(screen.getByTestId('success-square')).toHaveTextContent('')
  })

  it('shows the current line and updates it after a correct move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.getByText('e6')).toHaveClass('move-san')
    expect(screen.queryByText('Nc3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    await waitFor(() => {
      expect(screen.getByText('Nc3')).toHaveClass('move-san')
    })
  })

  it('shows the repertoire name as the first panel text', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    const name = screen.getByText("Queen's Gambit")
    const line = screen.getByText('d4')
    expect(name.closest('.side-panel')).toContainElement(name)
    expect(line.closest('.side-panel')).toContainElement(line)
    expect(name.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('puts the repertoire name above the board on a narrow screen', async () => {
    mockMatchMedia(true)
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    const name = screen.getByText("Queen's Gambit")
    const board = screen.getByTestId('train-fen')
    const line = screen.getByText('d4')
    expect(name.closest('.side-panel')).toBeNull()
    expect(line.closest('.side-panel')).toBeNull()
    expect(screen.getByRole('button', { name: 'Hint' }).closest('.side-panel')).toBeNull()
    expect(document.querySelector('.side-panel')).toBeNull()
    expect(name.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(line.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getAllByText("Queen's Gambit")).toHaveLength(1)
    expect(document.querySelector('.train-layout')).toContainElement(
      screen.getByRole('button', { name: 'Hint' }).closest('.train-actions'),
    )
    expect(screen.getByRole('button', { name: 'Hint' }).closest('.train-body')).toContainElement(
      screen.getByRole('button', { name: 'Hint' }),
    )
  })

  it('opens edit on the current chain', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(onEdit).toHaveBeenCalledWith(['e6', 'Nc3'])
  })

  it('starts the requested chain from initialSans', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const chains = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nc3'],
    ])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{
          [chains[0]!.sans]: createCard(chains[0]!.sans, 0),
          [chains[1]!.sans]: createCard(chains[1]!.sans, 0),
        }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        initialSans={['c6', 'Nc3']}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'c6']))
    })
    expect(screen.getByText('c6')).toHaveClass('move-san')
  })

  it('shows nothing due when the deck has no chains', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{}}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    expect(await screen.findByText('No due cards')).toBeInTheDocument()
  })

  it('saves the miss, then the failed retry with the card graded Again', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3']])
    // The trainer passes its live cards object, so copy each save when it happens.
    const saves: Array<{ card: SrsCard | undefined; stats: TrainerStats }> = []

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={(cards, stats) => {
          saves.push(structuredClone({ card: cards[chain!.sans], stats }))
        }}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(saves).toEqual([])

    await user.click(screen.getByRole('button', { name: 'play Nf3' }))
    const missSave = {
      card: createCard(chain!.sans, 0),
      stats: { misses: 1, failedRetries: 0, solves: 0, hints: 0 },
    }
    expect(saves).toEqual([missSave])

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
    expect(saves).toEqual([
      missSave,
      {
        card: expect.objectContaining({ key: chain!.sans, lapses: 1, reps: 0, ease: 2.3 }),
        stats: { misses: 1, failedRetries: 1, solves: 0, hints: 0 },
      },
    ])
  })

  it('ignores a pending wrong-move revert after Next', async () => {
    const onSave = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const chains = await persistDeck(repertoire, [
      ['e6', 'Nc3'],
      ['c6', 'Nc3'],
    ])

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{
          [chains[0]!.sans]: createCard(chains[0]!.sans, 0),
          // An already reviewed due card is picked before new ones, so Next opens this chain.
          [chains[1]!.sans]: { ...createCard(chains[1]!.sans, 0), rank: 1, reps: 1 },
        }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        initialSans={['e6', 'Nc3']}
        onSave={onSave}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.click(screen.getByRole('button', { name: 'play Nf3' }))
    expect(screen.getByTestId('fail-square')).toHaveTextContent('f3')
    expect(onSave).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    // The old revert timer is due now, but the new chain's opponent intro is not.
    await act(() => vi.advanceTimersByTimeAsync(TRAINER_WRONG_REVERT_MS))
    expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    expect(screen.getByTestId('fail-square')).toHaveTextContent('')
    // Hint saves only when the trainer is not busy, so no save means it is still locked.
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }))
    expect(onSave).toHaveBeenCalledTimes(1)

    await act(() =>
      vi.advanceTimersByTimeAsync(TRAINER_START_DELAY_MS - TRAINER_WRONG_REVERT_MS),
    )
    expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'c6']))
    expect(screen.getByText('Your move')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }))
    expect(onSave).toHaveBeenCalledTimes(2)
  })

  it('plays one opponent move and stays on the user turn under StrictMode', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const [chain] = await persistDeck(repertoire, [['e6', 'Nc3', 'Nf6', 'Nf3']])

    renderUi(
      <StrictMode>
        <TrainScreen
          repertoire={repertoire}
          cards={{ [chain!.sans]: createCard(chain!.sans, 0) }}
          stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
          onSave={vi.fn()}
          onEdit={vi.fn()}
        />
      </StrictMode>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    // Leave time for any leftover timer from the first effect run to change the board.
    await act(() => new Promise((resolve) => setTimeout(resolve, TRAINER_START_DELAY_MS)))
    expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(
      [...document.querySelectorAll('.move-san')].map((element) => element.textContent),
    ).toEqual(['d4', 'd5', 'c4', 'e6'])
    expect(screen.getByText('Your move')).toBeInTheDocument()
  })
})
