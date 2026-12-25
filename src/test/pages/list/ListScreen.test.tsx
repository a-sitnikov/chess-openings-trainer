import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { renderUi } from 'src/test/render'
import { ListScreen } from 'src/pages/list/ListScreen'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ListScreen', () => {
  it('shows a centered empty state with create and import when there are no repertoires', () => {
    renderUi(
      <ListScreen
        repertoires={[]}
        cardsByRep={{}}
        onOpen={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(screen.getByText('You have no openings in repertoire')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
    expect(screen.getByRole('link', { name: 'Import' })).toHaveAttribute('href', '/settings')
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
  })

  it('opens create from the empty list Create link', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/')

    renderUi(
      <ListScreen
        repertoires={[]}
        cardsByRep={{}}
        onOpen={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('link', { name: 'Create' }))

    expect(window.location.pathname).toBe('/create')
  })

  it('shows repertoire name, color, and start moves', async () => {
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
        onOpen={vi.fn()}
        onDelete={onDelete}
      />,
    )

    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
    expect(screen.queryByRole('button', { name: 'Create repertoire' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Color' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Start moves')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        (_, element) =>
          element?.classList.contains('list-repertoire-title') === true &&
          element.textContent === "Queen's Gambit, white",
      ),
    ).toBeInTheDocument()
    expect(screen.getByText("Queen's Gambit")).toHaveClass('list-repertoire-name')
    expect(screen.getByText(', white')).toHaveClass('list-repertoire-color')
    expect(screen.getByText('total 0 · due 0 · new 0')).toBeInTheDocument()
    expect(screen.getByText('d4', { selector: '.move-san' })).toBeInTheDocument()
    expect(screen.getByText('d5', { selector: '.move-san' })).toBeInTheDocument()
    expect(screen.getByText('c4', { selector: '.move-san' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Train' })).toHaveClass('list-train')
    expect(screen.getByRole('button', { name: 'Train' }).style.getPropertyValue('--button-height')).toBe('')
    expect(screen.getByRole('button', { name: 'Edit' }).style.getPropertyValue('--button-height')).toBe('')
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    expect(screen.queryByText(/N=/)).not.toBeInTheDocument()

    const deleteButton = screen.getByRole('button', { name: "Delete Queen's Gambit" })
    expect(deleteButton).toHaveTextContent('✕')
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

    await user.click(deleteButton)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onDelete).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: "Delete Queen's Gambit" }))
    await user.click(screen.getByRole('button', { name: 'Delete repertoire' }))

    expect(onDelete).toHaveBeenCalledWith(repertoire.id)
  })

  it('shows Create above the repertoire list', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    renderUi(
      <ListScreen
        repertoires={[repertoire]}
        cardsByRep={{}}
        onOpen={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    const create = screen.getByRole('link', { name: 'Create' })
    const card = screen.getByText(
      (_, element) =>
        element?.classList.contains('list-repertoire-title') === true &&
        element.textContent === "Queen's Gambit, white",
    )
    expect(create.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps Create available when the list is empty', () => {
    renderUi(
      <ListScreen
        repertoires={[]}
        cardsByRep={{}}
        onOpen={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
  })
})
