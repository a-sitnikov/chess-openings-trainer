import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrainScreen } from '../../../pages/train/TrainScreen'
import { renderUi } from '../../render'
import { positionKey } from '../../../utils/chess/position'
import { createRepertoire, saveLine } from '../../../utils/repertoire/tree'
import { createCard } from '../../../utils/srs/schedule'
import { clearAppStore } from '../../../utils/storage/db'
import { saveRepertoireTree } from '../../../utils/storage/local'
import type { Repertoire } from '../../../utils/repertoire/types'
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

async function persist(repertoire: Repertoire) {
  await saveRepertoireTree(repertoire)
  return repertoire
}

describe('TrainScreen', () => {
  it('keeps the final board and shows the success icon after a line is complete', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [target]: createCard(target, 0) }}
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
    expect(screen.getByTestId('train-fen')).toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    )
  })

  it('starts from the opening instead of a deep due position', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    const deep = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [deep]: createCard(deep, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByTestId('train-fen')).not.toHaveTextContent(
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']),
    )
  })

  it('starts the next card from the opening with a different branch', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    saveLine(repertoire, ['d4', 'd5', 'c4', 'c6', 'Nc3'])
    const startKey = positionKey(fenAfter(['d4', 'd5', 'c4']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [startKey]: createCard(startKey, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    const firstFen = await waitFor(() => {
      const fen = screen.getByTestId('train-fen').textContent ?? ''
      expect([fenAfter(['d4', 'd5', 'c4', 'e6']), fenAfter(['d4', 'd5', 'c4', 'c6'])]).toContain(fen)
      return fen
    })

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square').textContent).toBe('c3')
    })
    expect(screen.getByTestId('train-fen').textContent).toBe(
      fenAfter(
        firstFen === fenAfter(['d4', 'd5', 'c4', 'e6'])
          ? ['d4', 'd5', 'c4', 'e6', 'Nc3']
          : ['d4', 'd5', 'c4', 'c6', 'Nc3'],
      ),
    )

    await user.click(screen.getByRole('button', { name: 'Next card' }))

    const secondFen = await waitFor(() => {
      const fen = screen.getByTestId('train-fen').textContent ?? ''
      expect([fenAfter(['d4', 'd5', 'c4', 'e6']), fenAfter(['d4', 'd5', 'c4', 'c6'])]).toContain(fen)
      return fen
    })
    expect(secondFen).not.toBe(firstFen)
    expect(screen.getByTestId('success-square')).toHaveTextContent('')
  })

  it('shows sorted opponent replies and view stats after a correct move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    saveLine(repertoire, ['d4', 'd5', 'c4', 'Nf6', 'Nc3'])
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nc6', 'Nf3'])
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterStartNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'Nf6']))
    const afterNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    const afterNc6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nc6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{
          [afterE6]: {
            ...createCard(afterE6, 0),
            reps: 1,
            rank: 1,
            ease: 2.5,
            dueAt: Date.now() + 86_400_000,
          },
          [afterStartNf6]: {
            ...createCard(afterStartNf6, 0),
            reps: 11,
            rank: 1,
            ease: 2.5,
            dueAt: Date.now() + 86_400_000,
          },
          [afterNf6]: { ...createCard(afterNf6, 0), reps: 2, rank: 1, ease: 2.3, lapses: 1 },
          [afterNc6]: { ...createCard(afterNc6, 0), reps: 0, rank: 0, ease: 2.5 },
        }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByText('Your move')).toBeInTheDocument()
    expect(screen.getByText(/due left/)).toBeInTheDocument()
    expect(screen.queryByTestId('my-move-info')).not.toBeInTheDocument()
    const openingReplies = screen.getByTestId('opponent-choices')
    expect(screen.getByText("Repertoire's moves")).toBeInTheDocument()
    expect(
      openingReplies.compareDocumentPosition(screen.getByText('Your move')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(openingReplies).toHaveTextContent('e6')
    expect(openingReplies).toHaveTextContent('Nf6')
    expect(openingReplies.querySelector('.train-choice-san')).toHaveStyle({ fontWeight: 700 })

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    expect(await screen.findByText('Correct')).toBeInTheDocument()
    const replies = await screen.findByTestId('opponent-choices')
    expect(screen.queryByTestId('my-move-info')).not.toBeInTheDocument()
    expect(
      replies.compareDocumentPosition(screen.getByText('Correct')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.getByText("Repertoire's moves")).toBeInTheDocument()
    expect(replies).toHaveTextContent('Nc6')
    expect(replies).toHaveTextContent('Nf6')
    expect(replies.textContent?.indexOf('Nc6')).toBeLessThan(replies.textContent?.indexOf('Nf6') ?? -1)
    const firstMove = replies.querySelector('.train-choice-san')
    const secondMove = replies.querySelectorAll('.train-choice-san')[1]
    expect(firstMove).toHaveTextContent('Nc6')
    expect(firstMove).toHaveStyle({ fontWeight: 700 })
    expect(secondMove).toHaveTextContent('Nf6')
    expect(secondMove).not.toHaveStyle({ fontWeight: 700 })
    expect(screen.getByTestId('opponent-choices')).toHaveTextContent(
      'Nc6 rank 0 · ease 2.5 · reps 0 · lapses 0 · due',
    )
    expect(screen.getByTestId('opponent-choices')).toHaveTextContent(
      'Nf6 rank 1 · ease 2.3 · reps 2 · lapses 1 · due',
    )

    await waitFor(
      () => {
        expect(screen.getByText('Your move')).toBeInTheDocument()
      },
      { timeout: 2000 },
    )
    expect(screen.queryByTestId('my-move-info')).not.toBeInTheDocument()
    expect(screen.getByTestId('opponent-choices')).toBeInTheDocument()
  })

  it('shows the current line and updates it after a correct move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [target]: createCard(target, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.getByText('d5')).toHaveClass('move-san')
    expect(screen.getByText('c4')).toHaveClass('move-san')
    expect(screen.getByText('e6', { selector: '.move-san' })).toBeInTheDocument()
    expect(screen.queryByText('Nc3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'play Nc3' }))

    await waitFor(() => {
      expect(screen.getByText('Nc3')).toHaveClass('move-san')
    })
    expect(screen.queryByText('Nf6')).not.toBeInTheDocument()
  })

  it('shows the repertoire name as the first panel text', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [target]: createCard(target, 0) }}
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
    expect(name.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps train actions at the bottom and Edit on the right', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [target]: createCard(target, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })

    const hint = screen.getByRole('button', { name: 'Hint' })
    const edit = screen.getByRole('button', { name: 'Edit' })
    const actions = hint.closest('.panel-actions')
    expect(actions).toContainElement(screen.getByRole('button', { name: 'Solve' }))
    expect(actions).toContainElement(screen.getByRole('button', { name: 'Next card' }))
    expect(actions).toContainElement(edit)
    expect(hint.parentElement).not.toBe(edit.parentElement)
    expect(edit).toHaveStyle({ marginLeft: 'auto' })
    expect(hint.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await user.click(edit)
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onEdit).toHaveBeenCalledWith(['e6'])
  })

  it('opens edit on the current train line after a completed card', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    await persist(repertoire)

    renderUi(
      <TrainScreen
        repertoire={repertoire}
        cards={{ [target]: createCard(target, 0) }}
        stats={{ misses: 0, failedRetries: 0, solves: 0, hints: 0 }}
        onSave={vi.fn()}
        onEdit={onEdit}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('train-fen')).toHaveTextContent(fenAfter(['d4', 'd5', 'c4', 'e6']))
    })
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await waitFor(() => {
      expect(screen.getByTestId('success-square').textContent).not.toBe('')
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(onEdit).toHaveBeenCalledWith(['e6', 'Nc3'])
  })
})
