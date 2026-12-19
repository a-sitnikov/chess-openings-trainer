import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TrainScreen } from '../../../pages/train/TrainScreen'
import { renderUi } from '../../render'
import { positionKey } from '../../../utils/chess/position'
import { createRepertoire, saveLine } from '../../../utils/repertoire/tree'
import { createCard } from '../../../utils/srs/schedule'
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

afterEach(() => {
  cleanup()
})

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

  it('shows the current line and updates it after a correct move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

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
    expect(screen.getByText('e6')).toHaveClass('move-san')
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
