import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRepertoire } from '../../../utils/repertoire/chains'
import { renderUi } from '../../render'
import { ListScreen } from '../../../pages/list/ListScreen'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ListScreen', () => {
  it('asks for confirmation before deleting a repertoire', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const onDelete = vi.fn()

    renderUi(
      <ListScreen
        repertoires={[repertoire]}
        cardsByRep={{}}
        name=""
        color="white"
        startText=""
        onName={vi.fn()}
        onColor={vi.fn()}
        onStart={vi.fn()}
        onCreate={vi.fn()}
        onOpen={vi.fn()}
        onDelete={onDelete}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create repertoire' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Color' })).toBeInTheDocument()
    expect(screen.getByLabelText('Start moves')).toBeInTheDocument()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    expect(screen.queryByText(/N=/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Delete repertoire' }))

    expect(onDelete).toHaveBeenCalledWith(repertoire.id)
  })
})
