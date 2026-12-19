import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderUi } from '../render'
import { SaveButton } from '../../ui/SaveButton'

afterEach(() => {
  cleanup()
})

describe('SaveButton', () => {
  it('stays visually clickable after click without a tooltip', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(<SaveButton onSave={onSave} />)

    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeEnabled()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    await user.click(button)

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(button).toBeEnabled()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(button).not.toHaveAttribute('title')
  })

  it('labels the unsaved editor button Add line', () => {
    renderUi(<SaveButton label="Add line" saved={false} onSave={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Add line' })).toBeEnabled()
  })

  it('disables the editor button and labels it Saved without a tooltip', () => {
    renderUi(<SaveButton label="Add line" saved onSave={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Saved' })
    expect(button).toBeDisabled()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(button).not.toHaveAttribute('title', 'saved')
  })
})
