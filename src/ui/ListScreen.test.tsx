import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRepertoire } from '../repertoire/tree'
import { ListScreen } from '../App'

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
      n: 10,
    })
    const onDelete = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(
      <ListScreen
        repertoires={[repertoire]}
        cardsByRep={{}}
        name=""
        color="white"
        startText=""
        n={10}
        onName={vi.fn()}
        onColor={vi.fn()}
        onStart={vi.fn()}
        onN={vi.fn()}
        onCreate={vi.fn()}
        onOpen={vi.fn()}
        onDelete={onDelete}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(confirm).toHaveBeenCalled()
    expect(onDelete).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(onDelete).toHaveBeenCalledWith(repertoire.id)
  })
})
