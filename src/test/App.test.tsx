import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { createRepertoire, saveLine } from '../utils/repertoire/tree'
import { clearAppStore } from '../utils/storage/db'
import { saveRepertoireTree } from '../utils/storage/local'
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
      expect(screen.getByRole('button', { name: 'Create repertoire' })).toBeInTheDocument()
    })

    expect(document.title).toBe('Repertoires - Chess Openings Trainer')
  })

  it('sets edit, view, and train titles from the current page', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await saveRepertoireTree(repertoire)

    window.history.replaceState({}, '', `/edit/${repertoire.id}`)
    const edit = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Edit' })[0]).toHaveAttribute('aria-current', 'page')
    })
    expect(document.title).toBe('Edit - Chess Openings Trainer')
    edit.unmount()

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    const view = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'View' })[0]).toHaveAttribute('aria-current', 'page')
    })
    expect(document.title).toBe('View - Chess Openings Trainer')
    view.unmount()

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Train' })[0]).toHaveAttribute('aria-current', 'page')
    })
    expect(document.title).toBe('Train - Chess Openings Trainer')
  })

  it('opens edit on the current train position', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    await saveRepertoireTree(repertoire)

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
    })
    await waitFor(() => {
      expect(screen.getByText('e6', { selector: '.move-san' })).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/edit/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=e6')
    expect(screen.getByText('e6', { selector: '.move-san' })).toHaveClass('move-san')
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })
})
