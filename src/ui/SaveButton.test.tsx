import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SaveButton } from './SaveButton'

describe('SaveButton', () => {
  it('stays visually clickable and shows a saved tooltip after click', async () => {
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
    expect(screen.getByRole('tooltip')).toHaveTextContent('saved')
    expect(button).toHaveAttribute('title', 'saved')
  })
})
