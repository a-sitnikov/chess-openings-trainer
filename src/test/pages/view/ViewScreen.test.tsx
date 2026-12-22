import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ViewScreen } from 'src/pages/view/ViewScreen'
import { renderUi } from 'src/test/render'
import { createChain } from 'src/utils/repertoire/chains'
import { createRepertoire } from 'src/utils/repertoire/chains'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { clearAppStore } from 'src/utils/storage/db'
import { getRepertoire, putChain, putRepertoire } from 'src/utils/storage/local'

vi.mock('src/ui/Board', () => ({
  Board: ({ fen }: { fen: string }) => <div data-testid="board">{fen}</div>,
}))

beforeEach(async () => {
  await clearAppStore()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

async function persistDeck(repertoire: RepertoireMeta, lines: string[][] = []) {
  await putRepertoire(repertoire)
  for (const sans of lines) {
    await putChain(createChain(repertoire.id, repertoire.startSans, sans))
  }
}

describe('ViewScreen', () => {
  it('shows the empty state when the deck has no chains', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire)

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText('No saved chains yet.')).toBeInTheDocument()
    expect(screen.queryByTestId('board')).not.toBeInTheDocument()
  })

  it('shows the repertoire name, chain card, moves, and statistics', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 1 chains")).toBeInTheDocument()
    expect(screen.getAllByTestId('board')).toHaveLength(1)
    expect(screen.getByText('Nc3')).toBeInTheDocument()
    expect(screen.getByText(/rank 0/)).toBeInTheDocument()
  })

  it('mounts only a window of chain cards when the deck is large', async () => {
    const repertoire = createRepertoire({
      name: 'Many lines',
      color: 'white',
      startSans: [],
    })
    const lines: string[][] = []
    const firstMoves = new Chess().moves()
    for (const first of firstMoves) {
      lines.push([first])
      const afterFirst = new Chess()
      afterFirst.move(first)
      for (const reply of afterFirst.moves()) {
        if (lines.length >= 40) break
        lines.push([first, reply])
      }
      if (lines.length >= 40) break
    }
    await persistDeck(repertoire, lines)

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText('Many lines · 40 chains')).toBeInTheDocument()
    const mounted = screen.queryAllByTestId('board').length
    expect(mounted).toBeGreaterThan(0)
    expect(mounted).toBeLessThan(40)
  })

  it('does not open the editor when the chain card is clicked', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onTrain = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={onEdit}
        onTrain={onTrain}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 1 chains")).toBeInTheDocument()
    await user.click(screen.getByText('Nc3'))

    expect(onEdit).not.toHaveBeenCalled()
    expect(onTrain).not.toHaveBeenCalled()
  })

  it('opens the editor from the chain menu', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={onEdit}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 1 chains")).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chain actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledWith(['e6', 'Nc3'])
  })

  it('opens training from the chain menu', async () => {
    const user = userEvent.setup()
    const onTrain = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={onTrain}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 1 chains")).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chain actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Train' }))

    expect(onTrain).toHaveBeenCalledWith(['e6', 'Nc3'])
  })

  it('asks for confirmation before deleting a chain from the hover menu', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={onEdit}
        onTrain={vi.fn()}
        onDelete={onDelete}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 1 chains")).toBeInTheDocument()

    await user.hover(screen.getByText('Nc3'))
    await user.click(screen.getByRole('button', { name: 'Chain actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()
    expect(onEdit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByText("Queen's Gambit · 1 chains")).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Chain actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Delete chain' }))

    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledTimes(1)
    })
    expect(await screen.findByText('No saved chains yet.')).toBeInTheDocument()
    expect((await getRepertoire(repertoire.id))?.total).toBe(0)
  })
})
