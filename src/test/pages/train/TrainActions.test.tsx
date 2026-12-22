import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TrainActions } from 'src/pages/train/TrainActions'
import { renderUi } from 'src/test/render'

afterEach(() => {
  cleanup()
})

describe('TrainActions', () => {
  it('calls hint, solve, next card, and edit', async () => {
    const user = userEvent.setup()
    const onHint = vi.fn()
    const onSolve = vi.fn()
    const onNextCard = vi.fn()
    const onEdit = vi.fn()

    renderUi(
      <TrainActions
        lineComplete={false}
        onHint={onHint}
        onSolve={onSolve}
        onNextCard={onNextCard}
        onEdit={onEdit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Hint' }))
    await user.click(screen.getByRole('button', { name: 'Solve' }))
    await user.click(screen.getByRole('button', { name: 'Next card' }))
    await user.click(screen.getByRole('button', { name: 'Edit' }))

    expect(onHint).toHaveBeenCalledTimes(1)
    expect(onSolve).toHaveBeenCalledTimes(1)
    expect(onNextCard).toHaveBeenCalledTimes(1)
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('disables Hint and Solve when the line is complete', () => {
    renderUi(
      <TrainActions
        lineComplete
        onHint={vi.fn()}
        onSolve={vi.fn()}
        onNextCard={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Hint' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Solve' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
  })

  it('shows the pen icon on the Edit button', () => {
    renderUi(
      <TrainActions
        lineComplete={false}
        onHint={vi.fn()}
        onSolve={vi.fn()}
        onNextCard={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    const edit = screen.getByRole('button', { name: 'Edit' })
    expect(edit).toHaveTextContent('✐')
    expect(edit).not.toHaveTextContent('Edit')
  })

  it('keeps every action button in one group and stretches the space before Edit', () => {
    renderUi(
      <TrainActions
        lineComplete={false}
        onHint={vi.fn()}
        onSolve={vi.fn()}
        onNextCard={vi.fn()}
        onEdit={vi.fn()}
      />,
    )

    const hint = screen.getByRole('button', { name: 'Hint' })
    const edit = screen.getByRole('button', { name: 'Edit' })
    const group = hint.closest('.mantine-Group-root')

    expect(group).toContainElement(screen.getByRole('button', { name: 'Solve' }))
    expect(group).toContainElement(screen.getByRole('button', { name: 'Next card' }))
    expect(group).toContainElement(edit)
    expect(edit).toHaveStyle({ marginLeft: 'auto' })
    expect(
      screen.getByRole('button', { name: 'Next card' }).compareDocumentPosition(edit) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})
