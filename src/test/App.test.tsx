import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { createChain, createRepertoire } from '../utils/repertoire/chains'
import { clearAppStore } from '../utils/storage/db'
import { listRepertoires, putChain, putRepertoire } from '../utils/storage/local'
import { renderUi } from './render'

vi.mock('../ui/Board', () => ({
  Board: () => <div data-testid="board" />,
}))

vi.mock('../utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'g8f6',
    rankMoves: async () => [],
  }),
}))

vi.mock('../utils/explorer/lichess', () => ({
  fetchMostPlayed: async () => [],
}))

vi.mock('../utils/explorer/openingName', () => ({
  fetchOpeningName: async () => null,
}))

afterEach(() => {
  cleanup()
})

describe('App page titles', () => {
  beforeEach(async () => {
    await clearAppStore()
    window.history.replaceState({}, '', '/')
    document.title = 'Chess Openings Trainer'
  })

  it('sets the list page title to Repertoires - Chess Openings Trainer', async () => {
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Create' })[0]).toBeInTheDocument()
    })

    expect(document.title).toBe('Repertoires - Chess Openings Trainer')
  })

  it('opens the settings page with placeholder export and import buttons', async () => {
    window.history.replaceState({}, '', '/settings')
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    })

    expect(document.title).toBe('Settings - Chess Openings Trainer')
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Open settings' })[0]).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('button', { name: 'Export' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
  })

  it('sets edit, view, and train titles from the current page', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)

    window.history.replaceState({}, '', `/edit/${repertoire.id}`)
    const edit = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Repertoires' })[0]).not.toHaveAttribute('aria-current', 'page')
    })
    expect(document.title).toBe('Edit - Chess Openings Trainer')
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    edit.unmount()

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    const view = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Repertoires' })[0]).not.toHaveAttribute('aria-current', 'page')
    })
    expect(screen.queryByRole('link', { name: 'View' })).not.toBeInTheDocument()
    expect(document.title).toBe('View - Chess Openings Trainer')
    view.unmount()

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)
    await waitFor(() => {
      expect(document.title).toBe('Train - Chess Openings Trainer')
    })
    expect(screen.queryAllByRole('link', { name: 'Train' })).toHaveLength(0)
  })

  it('opens the create page from the list and goes to edit after save', async () => {
    const user = userEvent.setup()
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Create' })[0]).toBeInTheDocument()
    })

    await user.click(screen.getAllByRole('link', { name: 'Create' })[0]!)
    await waitFor(() => {
      expect(window.location.pathname).toBe('/create')
    })
    expect(document.title).toBe('Create - Chess Openings Trainer')
    expect(screen.getByLabelText('Name')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), "Queen's Gambit")
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(window.location.pathname).toMatch(/^\/edit\//)
    })
    expect(document.title).toBe('Edit - Chess Openings Trainer')
    expect(await screen.findByText("Queen's Gambit")).toBeInTheDocument()
  })

  it('opens edit on the current train chain at its last move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6']))

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/edit/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=e6-Nc3-Nf6')
    expect(screen.getByText('Nf6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })

  it('opens edit on the clicked view chain at its last move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6']))

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    renderUi(<App />)

    expect(await screen.findByText('Nf6')).toBeInTheDocument()
    await user.click(screen.getByText('Nf6'))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/edit/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=e6-Nc3-Nf6')
    expect(screen.getByText('Nf6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })

  it('opens edit from a mixed-case url line', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    window.history.replaceState({}, '', `/edit/${repertoire.id}?line=E6-nC3`)
    renderUi(<App />)

    expect(await screen.findByText('Nc3', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByText('e6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.queryByText('Illegal move in line')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('renames a repertoire from the editor and shows the new name on the list', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)

    window.history.replaceState({}, '', `/edit/${repertoire.id}`)
    renderUi(<App />)

    await user.click(await screen.findByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByRole('button', { name: 'Slav Defense' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('link', { name: 'Repertoires' })[0]!)
    expect(await screen.findByText('Slav Defense, white')).toBeInTheDocument()
    expect(screen.queryByText("Queen's Gambit, white")).not.toBeInTheDocument()
    expect((await listRepertoires())[0]?.name).toBe('Slav Defense')
  })
})
