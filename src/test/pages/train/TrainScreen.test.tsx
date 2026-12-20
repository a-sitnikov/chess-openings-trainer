import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrainScreen } from '../../../pages/train/TrainScreen'
import { renderUi } from '../../render'
import { createChain, startFen } from '../../../utils/repertoire/chains'
import { createRepertoire } from '../../../utils/repertoire/chains'
import { createCard } from '../../../utils/srs/schedule'
import { clearAppStore } from '../../../utils/storage/db'
import { putChain, putRepertoire } from '../../../utils/storage/local'
import type { RepertoireMeta } from '../../../utils/repertoire/types'
import { Chess } from 'chess.js'

vi.mock('../../../ui/Board', () => ({
  Board: ({
    fen,
    onMove,
    successSquare,
  }: {
    fen: string
    onMove?: (san: string) => void
    successSquare?: string
  }) => (
    <div>
      <div data-testid="train-fen">{fen}</div>
      <div data-testid="success-square">{successSquare ?? ''}</div>
      <button type="button" onClick={() => onMove?.('e6')}>
        play e6
      </button>
      <button type="button" onClick={() => onMove?.('c6')}>
        play c6
      </button>
      <button type="button" onClick={() => onMove?.('Nc3')}>
        play Nc3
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
  await clearAppStore()
})

afterEach(() => {
  cleanup()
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

describe('TrainScreen', () => {
  it('starts at the initial position and plays both sides', async () => {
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
        cards={{ [chain!.id]: createCard(chain!.id, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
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
        cards={{ [chain!.id]: createCard(chain!.id, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })
    expect(screen.getByTestId('success-square')).toHaveTextContent('')

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    await waitFor(() => {
      expect(screen.getByTestId('success-square')).toHaveTextContent('c3')
    })
    expect(screen.getByTestId('train-fen')).toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    )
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
          [chains[0]!.id]: createCard(chains[0]!.id, 0),
          [chains[1]!.id]: createCard(chains[1]!.id, 0),
        }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    const firstWasE6 = (screen.getByTestId('train-fen').textContent ?? '') === fenAfter(['d4', 'd5', 'c4', 'e6'])
    if (!firstWasE6) {
      await user.click(screen.getByRole('button', { name: 'play c6' }))
    }
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square').textContent).toBe('c3')
    })

    await user.click(screen.getByRole('button', { name: 'Next card' }))

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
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
        cards={{ [chain!.id]: createCard(chain!.id, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })
    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.queryByText('e6')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'play e6' }))

    await waitFor(() => {
      expect(screen.getByText('e6')).toHaveClass('move-san')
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
        cards={{ [chain!.id]: createCard(chain!.id, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })

    const name = screen.getByText("Queen's Gambit")
    const line = screen.getByText('d4')
    expect(name.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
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
        cards={{ [chain!.id]: createCard(chain!.id, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(startFen(repertoire))
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(onEdit).toHaveBeenCalledWith(['e6', 'Nc3'])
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
})
