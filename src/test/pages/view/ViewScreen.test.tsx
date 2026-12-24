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

const { fetchMostPlayed } = vi.hoisted(() => ({
  fetchMostPlayed: vi.fn(
    async (_fen: string) => [] as Array<{ uci: string; san: string; games: number }>,
  ),
}))

vi.mock('src/ui/Board', () => ({
  Board: ({ fen }: { fen: string }) => <div data-testid="board">{fen}</div>,
}))

vi.mock('src/utils/explorer/lichess', () => ({
  fetchMostPlayed,
}))

beforeEach(async () => {
  await clearAppStore()
  fetchMostPlayed.mockReset()
  fetchMostPlayed.mockResolvedValue([])
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.history.replaceState({}, '', '/')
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
    expect(document.querySelector('.view-page')).toBeInTheDocument()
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
    expect(document.querySelector('.view-page')).toBeInTheDocument()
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

  it('switches from cards to a fully opened opponent-my tree', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6', 'e3'],
      ['Nf6'],
    ])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 2 chains")).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Cards' })).toBeChecked()
    expect(screen.getAllByTestId('board')).toHaveLength(2)

    await user.click(screen.getByRole('radio', { name: 'Tree' }))

    expect(window.location.search).toBe('?view=tree')
    expect(screen.getByRole('radio', { name: 'Tree' })).toBeChecked()
    expect(screen.queryByTestId('board')).not.toBeInTheDocument()
    expect(screen.getByRole('tree')).toBeInTheDocument()
    expect(screen.getByText('1. d4 d5 2. c4')).toBeVisible()
    expect(screen.getByText('2. e6')).toBeVisible()
    expect(screen.getByText('3. Nc3')).toBeVisible()
    expect(screen.getByText('3. Nf6')).toBeVisible()
    expect(screen.getByText('4. e3')).toBeVisible()
    expect(screen.getByText('2. Nf6')).toBeVisible()
    expect(screen.queryAllByText('+')).toHaveLength(0)
    expect(screen.getByText('1. d4 d5 2. c4').closest('.view-chain-tree-root')).toHaveTextContent(
      '- 1. d4 d5 2. c4 edit',
    )
    expect(screen.getByText('2. e6').closest('.view-chain-tree-label')).toHaveTextContent(
      '- 2. e6 3. Nc3',
    )
    expect(screen.getByText('3. Nf6').closest('.view-chain-tree-label')).toHaveTextContent(
      '3. Nf6 4. e3',
    )
    expect(screen.getByText('2. Nf6').closest('.view-chain-tree-label')).toHaveTextContent('2. Nf6')
    expect(screen.getByText('2. Nf6').closest('.view-chain-tree-incomplete')).toHaveClass(
      'move-san-unplayed',
    )

    const paired = screen.getByText('2. e6').closest('.view-chain-tree-label')
    expect(paired?.querySelectorAll('.view-chain-tree-move')).toHaveLength(2)
    expect(paired?.querySelector('.view-chain-tree-move')).toHaveTextContent('2. e6')
    expect(paired?.querySelectorAll('.view-chain-tree-move')[1]).toHaveTextContent('3. Nc3')
    expect(screen.getByRole('tree')).toHaveStyle({ '--chain-tree-first-move': '6ch' })
    expect(screen.getByRole('tree')).toHaveStyle({ '--chain-tree-second-move': '6ch' })

    await user.click(
      screen.getByText('2. e6').closest('.view-chain-tree-label')!.querySelector(
        '.view-chain-tree-expand',
      )!,
    )
    expect(screen.getByText('2. e6').closest('.view-chain-tree-label')).toHaveTextContent(
      '+ 2. e6 3. Nc3',
    )
    expect(screen.queryByText('3. Nf6')).not.toBeInTheDocument()
  })

  it('switches the tree between root leaves and all leaves under root', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6', 'e3'],
      ['c6', 'Nf3'],
    ])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 2 chains")).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Tree' }))

    expect(screen.getByRole('button', { name: 'Show move 3' })).toHaveTextContent('3')
    expect(screen.getByRole('button', { name: 'Show move 4' })).toHaveTextContent('4')
    expect(screen.getByRole('button', { name: 'Show move 3' })).not.toHaveAttribute('aria-pressed')
    expect(screen.getByRole('button', { name: 'Show move 4' })).not.toHaveAttribute('aria-pressed')
    expect(screen.queryByRole('button', { name: 'Show move 1' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show move 2' })).not.toBeInTheDocument()
    expect(screen.getByText('3. Nf6')).toBeVisible()
    expect(screen.getByText('4. e3')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Show move 4' }))
    expect(screen.getByText('2. e6')).toBeVisible()
    expect(screen.getByText('3. Nf6')).toBeVisible()
    expect(screen.getByText('4. e3')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Show move 3' }))
    expect(screen.getByRole('button', { name: 'Show move 3' })).not.toHaveAttribute('aria-pressed')
    expect(screen.getByText('2. e6')).toBeVisible()
    expect(screen.getByText('2. c6')).toBeVisible()
    expect(screen.queryByText('3. Nf6')).not.toBeInTheDocument()
    expect(screen.queryByText('4. e3')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show move 3' }))
    expect(screen.getByText('2. e6')).toBeVisible()
    expect(screen.getByText('3. Nf6')).toBeVisible()
    expect(screen.getByText('4. e3')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Show move 3' }))
    expect(screen.queryByText('3. Nf6')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show move 4' }))
    expect(screen.getByText('3. Nf6')).toBeVisible()
    expect(screen.getByText('4. e3')).toBeVisible()
  })

  it('opens the editor after a complete opponent-my tree move', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [
      ['e6', 'Nc3', 'Nf6'],
      ['Nf6'],
    ])

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={onEdit}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByText("Queen's Gambit · 2 chains")).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Tree' }))

    const root = screen.getByText('1. d4 d5 2. c4').closest('.view-chain-tree-root')
    const paired = screen.getByText('2. e6').closest('.view-chain-tree-label')
    expect(root?.querySelector('.view-chain-tree-edit')).toHaveTextContent('edit')
    expect(paired).toHaveTextContent('3. Nc3 edit')
    expect(paired?.querySelector('.view-chain-tree-edit')).toHaveTextContent('edit')
    expect(
      screen.getByText('2. Nf6').closest('.view-chain-tree-label')?.querySelector(
        '.view-chain-tree-edit',
      ),
    ).toBeNull()
    expect(screen.queryByText('3. Nf6')).not.toBeInTheDocument()

    await user.click(screen.getByText('2. e6'))
    expect(onEdit).not.toHaveBeenCalled()

    await user.click(paired!.querySelector('.view-chain-tree-edit')!)
    expect(onEdit).toHaveBeenCalledWith(['e6', 'Nc3'])

    await user.click(root!.querySelector('.view-chain-tree-edit')!)
    expect(onEdit).toHaveBeenCalledWith([])
  })

  it('shows most-played unplayed moves when the branch has my replies', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])
    fetchMostPlayed.mockImplementation(async (fen: string) => {
      if (fen.startsWith('rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR')) {
        return [
          { uci: 'e7e6', san: 'e6', games: 80 },
          { uci: 'c7c5', san: 'c5', games: 40 },
        ]
      }
      return []
    })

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
    await user.click(screen.getByRole('radio', { name: 'Tree' }))

    expect(await screen.findByText('2. c5')).toBeVisible()
    expect(screen.getByText('2. c5').closest('.view-chain-tree-label')).toHaveTextContent('2. c5 *40')
    expect(screen.getByText('2. e6').closest('.view-chain-tree-label')).toHaveTextContent(
      '2. e6 *80 3. Nc3',
    )
    expect(screen.getByText('*40')).toHaveClass('view-chain-tree-games')
    expect(screen.getByText('*80')).toHaveClass('view-chain-tree-games')
    expect(screen.getByText('*40')).toHaveClass('move-san-unplayed')
    expect(screen.getByText('*80')).toHaveClass('move-san-unplayed')
    expect(screen.getByText('2. c5').closest('.view-chain-tree-incomplete')).toHaveClass(
      'move-san-unplayed',
    )
    expect(screen.getByText('2. e6').closest('.view-chain-tree-label')).not.toHaveClass(
      'move-san-unplayed',
    )
    expect(screen.getByText('3. Nc3').closest('.view-chain-tree-move')).not.toHaveTextContent('*')
    expect(screen.getByText('*80').closest('.view-chain-tree-opponent')).toHaveTextContent('2. e6 *80')
    expect(screen.getByText('*40').closest('.view-chain-tree-opponent')).toHaveTextContent('2. c5 *40')
    expect(screen.getByText('3. Nc3').closest('.view-chain-tree-opponent')).toBeNull()
    expect(screen.getByRole('tree')).toHaveStyle({ '--chain-tree-first-move': '9ch' })
    expect(screen.getByRole('tree')).toHaveStyle({ '--chain-tree-second-move': '6ch' })
    expect(screen.queryAllByText('+')).toHaveLength(0)
  })

  it('opens the tree when the view url asks for it', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await persistDeck(repertoire, [['e6', 'Nc3']])
    window.history.replaceState({}, '', `/view/${repertoire.id}?view=tree`)

    renderUi(
      <ViewScreen
        repertoire={repertoire}
        cards={{}}
        onEdit={vi.fn()}
        onTrain={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(await screen.findByRole('tree')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Tree' })).toBeChecked()
    expect(screen.queryByTestId('board')).not.toBeInTheDocument()
  })
})
