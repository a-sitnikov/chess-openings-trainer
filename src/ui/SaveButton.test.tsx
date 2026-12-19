import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SaveButton } from './SaveButton'

afterEach(() => {
  cleanup()
})

describe('SaveButton', () => {
  it('stays visually clickable after click without a tooltip', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<SaveButton onSave={onSave} />)

    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeEnabled()
    expect(button).toHaveStyle({ cursor: 'pointer' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    await user.click(button)

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(button).toBeEnabled()
    expect(button).toHaveClass('active')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(button).not.toHaveAttribute('title')
  })

  it('labels the unsaved editor button Add line', () => {
    render(<SaveButton label="Add line" saved={false} onSave={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Add line' })).toBeEnabled()
  })

  it('disables the editor button and labels it Saved without a tooltip', () => {
    render(<SaveButton label="Add line" saved onSave={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Saved' })
    expect(button).toBeDisabled()
    expect(button.className).toBe('')
    expect(button).not.toHaveClass('primary')
    expect(button).not.toHaveClass('active')
    expect(button).not.toHaveClass('saved')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(button).not.toHaveAttribute('title', 'saved')
  })
})
