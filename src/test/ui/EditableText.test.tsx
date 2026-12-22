import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderUi } from '../render'
import { EditableText } from 'src/ui/EditableText'

afterEach(() => {
  cleanup()
})

describe('EditableText', () => {
  it('shows a pen icon to the right of the text', () => {
    renderUi(
      <EditableText
        name="Queen's Gambit"
        label="Name"
        requiredError="Name is required"
        onSave={vi.fn()}
      />,
    )

    const text = screen.getByText("Queen's Gambit")
    const pen = screen.getByRole('button', { name: "Queen's Gambit" }).querySelector('.editable-text-pen')

    expect(pen).not.toBeNull()
    expect(pen).toHaveTextContent('✐')
    expect(text.compareDocumentPosition(pen!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('turns the name into an input with apply and reset buttons', async () => {
    const user = userEvent.setup()
    renderUi(
      <EditableText
        name="Queen's Gambit"
        label="Name"
        requiredError="Name is required"
        onSave={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))

    const apply = screen.getByRole('button', { name: 'Apply' })
    const reset = screen.getByRole('button', { name: 'Reset name' })

    expect(screen.getByLabelText('Name')).toHaveValue("Queen's Gambit")
    expect(apply).toHaveTextContent('✓')
    expect(apply.compareDocumentPosition(reset) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: "Queen's Gambit" })).not.toBeInTheDocument()
  })

  it('resets when clicking outside without a name change', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(
      <>
        <EditableText
          name="Queen's Gambit"
          label="Name"
          requiredError="Name is required"
          onSave={onSave}
        />
        <button type="button">Outside</button>
      </>,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.click(screen.getByRole('button', { name: 'Outside' }))

    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('keeps the editor open when clicking outside after the name changes', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(
      <>
        <EditableText
          name="Queen's Gambit"
          label="Name"
          requiredError="Name is required"
          onSave={onSave}
        />
        <button type="button">Outside</button>
      </>,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Outside' }))

    expect(screen.getByLabelText('Name')).toHaveValue('Slav Defense')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('resets the edited name from the reset button', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(
      <EditableText
        name="Queen's Gambit"
        label="Name"
        requiredError="Name is required"
        onSave={onSave}
      />,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Reset name' }))

    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('saves a trimmed new name from the apply button', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(
      <EditableText
        name="Queen's Gambit"
        label="Name"
        requiredError="Name is required"
        onSave={onSave}
      />,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), '  Slav Defense  ')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(onSave).toHaveBeenCalledWith('Slav Defense')
  })

  it('keeps the input open when Apply is clicked with an empty value', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(
      <EditableText
        name="Queen's Gambit"
        label="Title"
        requiredError="Title is required"
        onSave={onSave}
      />,
    )

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Title'))
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByText('Title is required')).toBeInTheDocument()
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })
})
