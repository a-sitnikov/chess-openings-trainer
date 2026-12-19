import { cleanup, screen } from '@testing-library/react'
import { Chess } from 'chess.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ViewScreen } from '../../../pages/view/ViewScreen'
import { renderUi } from '../../render'
import {
  createRepertoire,
  listUserPositions,
  saveLine,
} from '../../../utils/repertoire/tree'
import type { Repertoire } from '../../../utils/repertoire/types'
import { clearAppStore } from '../../../utils/storage/db'
import { saveRepertoireTree } from '../../../utils/storage/local'

vi.mock('../../../ui/Board', () => ({
  Board: () => <div data-testid="board" />,
}))

beforeEach(async () => {
  await clearAppStore()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function repertoireWithManyPositions(minCount: number): Repertoire {
  const repertoire = createRepertoire({
    name: 'Many lines',
    color: 'white',
    startSans: [],
  })
  const queue: string[][] = [[]]

  while (listUserPositions(repertoire).length < minCount && queue.length > 0) {
    const prefix = queue.shift()
    if (!prefix) break
    const chess = new Chess()
    for (const san of prefix) chess.move(san)
    for (const san of chess.moves().slice(0, 4)) {
      const next = [...prefix, san]
      const afterWhite = new Chess()
      for (const played of next) afterWhite.move(played)
      const reply = afterWhite.moves()[0]
      if (!reply) continue
      const line = [...next, reply]
      saveLine(repertoire, line)
      if (line.length < 10) queue.push(line)
    }
  }

  return repertoire
}

describe('ViewScreen', () => {
  it('shows the empty state when the repertoire has no saved positions', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await saveRepertoireTree(repertoire)

    renderUi(<ViewScreen repertoire={repertoire} cards={{}} />)

    expect(await screen.findByText('No saved positions yet.')).toBeInTheDocument()
    expect(screen.queryByTestId('board')).not.toBeInTheDocument()
  })

  it('shows the repertoire name, position card, and accepted move', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    await saveRepertoireTree(repertoire)

    renderUi(<ViewScreen repertoire={repertoire} cards={{}} />)

    expect(await screen.findByText("Queen's Gambit · 1 positions")).toBeInTheDocument()
    expect(screen.getAllByTestId('board')).toHaveLength(1)
    expect(screen.getByText('Nc3')).toBeInTheDocument()
    expect(screen.getByText(/rank 0/)).toBeInTheDocument()
  })

  it('mounts only a window of position cards when the repertoire is large', async () => {
    const repertoire = repertoireWithManyPositions(40)
    const positions = listUserPositions(repertoire)
    await saveRepertoireTree(repertoire)

    expect(positions.length).toBeGreaterThanOrEqual(40)

    renderUi(<ViewScreen repertoire={repertoire} cards={{}} />)

    expect(await screen.findByText(`Many lines · ${positions.length} positions`)).toBeInTheDocument()
    const mounted = screen.queryAllByTestId('board').length
    expect(mounted).toBeGreaterThan(0)
    expect(mounted).toBeLessThan(positions.length)
  })
})
