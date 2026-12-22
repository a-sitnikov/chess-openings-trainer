import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderUi } from '../render'
import { DeleteButton } from 'src/ui/DeleteButton'

afterEach(() => {
  cleanup()
})

describe('DeleteButton', () => {
  it('asks for confirmation before deleting', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    renderUi(
      <DeleteButton
        label="Delete Queen's Gambit"
        title="Delete repertoire"
        message="Delete Queen's Gambit?"
        confirmLabel="Delete repertoire"
        onConfirm={onConfirm}
      />,
    )

    const button = screen.getByRole('button', { name: "Delete Queen's Gambit" })
    expect(button).toHaveTextContent('✕')
    expect(button).toHaveAttribute('data-size', 'input-sm')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(button)

    expect(screen.getByRole('dialog', { name: 'Delete repertoire' })).toBeInTheDocument()
    expect(screen.getByText("Delete Queen's Gambit?")).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: "Delete Queen's Gambit" }))
    await user.click(screen.getByRole('button', { name: 'Delete repertoire' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not open confirmation when disabled', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    renderUi(
      <DeleteButton
        label="Delete Yandex Disk"
        title="Delete"
        message="Disconnect Yandex Disk? The cloud file stays."
        confirmLabel="Delete"
        disabled
        onConfirm={onConfirm}
      />,
    )

    const button = screen.getByRole('button', { name: 'Delete Yandex Disk' })
    expect(button).toBeDisabled()

    await user.click(button)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
