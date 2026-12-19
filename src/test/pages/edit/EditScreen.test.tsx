import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditScreen } from '../../../pages/edit/EditScreen'
import { renderUi } from '../../render'
import { positionKey } from '../../../utils/chess/position'
import {
  acceptedMoves,
  createRepertoire,
  opponentMoves,
  startKey,
} from '../../../utils/repertoire/tree'
import type { Repertoire } from '../../../utils/repertoire/types'

vi.mock('../../../ui/Board', () => ({
  Board: ({ onMove }: { onMove?: (san: string) => void }) => (
    <div>
      <button type="button" onClick={() => onMove?.('Bf5')}>
        play Bf5
      </button>
      <button type="button" onClick={() => onMove?.('cxd5')}>
        play cxd5
      </button>
      <button type="button" onClick={() => onMove?.('e6')}>
        play e6
      </button>
      <button type="button" onClick={() => onMove?.('Nc3')}>
        play Nc3
      </button>
      <button type="button" onClick={() => onMove?.('Nf6')}>
        play Nf6
      </button>
    </div>
  ),
}))

vi.mock('../../../utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'c2d5',
    rankMoves: async () => [],
  }),
}))

vi.mock('../../../utils/explorer/lichess', () => ({
  fetchMostPlayed: async () => [],
}))

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function whiteRepertoire() {
  return createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: ['d4', 'd5', 'c4'],
  })
}

async function saveCurrentLine(user: ReturnType<typeof userEvent.setup>) {
  const add = screen.queryByRole('button', { name: 'Add line' })
  if (add) await user.click(add)
}

afterEach(() => {
  cleanup()
})

describe('EditScreen', () => {
  it('does not add the last position when save happens before a user move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play Bf5' }))
    await saveCurrentLine(user)

    const saved = (onSave.mock.calls[0]?.[0] as Repertoire | undefined) ?? repertoire
    const afterBf5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'Bf5']))

    expect(opponentMoves(saved, startKey(saved))).not.toContain('Bf5')
    expect(saved.nodes[afterBf5]).toBeUndefined()
  })

  it('saves the line when the user move is last', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play Bf5' }))
    await user.click(screen.getByRole('button', { name: 'play cxd5' }))
    await user.click(screen.getByRole('button', { name: 'Add line' }))

    const saved = onSave.mock.calls[0]?.[0] as Repertoire
    const afterBf5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'Bf5']))

    expect(opponentMoves(saved, startKey(saved))).toContain('Bf5')
    expect(acceptedMoves(saved, afterBf5)).toEqual(['cxd5'])
  })

  it('drops a trailing opponent reply so the saved line ends with the user move', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()

    renderUi(<EditScreen repertoire={repertoire} cards={{}} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'play e6' }))
    await user.click(screen.getByRole('button', { name: 'play Nc3' }))
    await user.click(screen.getByRole('button', { name: 'play Nf6' }))
    await saveCurrentLine(user)

    const saved = (onSave.mock.calls[0]?.[0] as Repertoire | undefined) ?? repertoire
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterNc3 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    const afterNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))

    expect(acceptedMoves(saved, afterE6)).toEqual(['Nc3'])
    expect(opponentMoves(saved, afterNc3)).not.toContain('Nf6')
    expect(saved.nodes[afterNf6]).toBeUndefined()
  })
})
