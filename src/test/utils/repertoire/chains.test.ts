import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
  chainLastFen,
  chainMoves,
  chainSans,
  createChain,
  pickChainForLine,
  pickEditChain,
  saveAction,
} from '../../../utils/repertoire/chains'
import { createCard } from '../../../utils/srs/schedule'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

const startSans = ['d4', 'd5', 'c4']
const lineSans = ['e6', 'Nc3', 'Nf6']

describe('chains', () => {
  it('stores the last position after the chain moves', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(chain.repertoireId).toBe('rep-1')
    expect(chain.sans).toBe('e6 Nc3 Nf6 ')
    expect(chainSans(lineSans)).toBe(chain.sans)
    expect(chainMoves(chain.sans)).toEqual(lineSans)
    expect(chain.lastFen).toBe(fenAfter([...startSans, ...lineSans]))
    expect(chainLastFen(startSans, lineSans)).toBe(chain.lastFen)
  })

  it('creates a new chain when the deck has none', () => {
    expect(saveAction(null, ['e6', 'Nc3'])).toBe('create')
  })

  it('marks the line saved when it matches the open chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, lineSans)).toBe('saved')
  })

  it('disables save when the line is a prefix of the open chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3'])).toBe('disabled')
    expect(saveAction(chain, [])).toBe('disabled')
  })

  it('updates when the last move changes', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3', 'Nc6'])).toBe('update')
  })

  it('updates when the line extends past the last move', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3', 'Nf6', 'Nf3'])).toBe('update')
  })

  it('creates a new chain when a middle move changes', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nf3'])).toBe('create')
    expect(saveAction(chain, ['c6', 'Nc3'])).toBe('create')
  })

  it('opens the due chain for Edit', () => {
    const due = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const later = createChain('rep-1', startSans, ['c6', 'Nc3'])
    const now = 1_000
    const cards = {
      [due.id]: { ...createCard(due.id, now), dueAt: now },
      [later.id]: { ...createCard(later.id, now), dueAt: now + 10_000, reps: 1, rank: 1 },
    }

    expect(pickEditChain([later, due], cards, now)?.id).toBe(due.id)
  })

  it('falls back to the earliest chain when none are due', () => {
    const first = { ...createChain('rep-1', startSans, ['e6']), id: 'a' }
    const second = { ...createChain('rep-1', startSans, ['c6']), id: 'b' }
    const now = 1_000
    const cards = {
      a: { ...createCard('a', now), dueAt: now + 20_000, reps: 1, rank: 2 },
      b: { ...createCard('b', now), dueAt: now + 5_000, reps: 1, rank: 1 },
    }

    expect(pickEditChain([first, second], cards, now)?.id).toBe('b')
  })

  it('switches to the chain that already contains the played line', () => {
    const current = { ...createChain('rep-1', startSans, ['e6', 'Nc3']), id: 'a' }
    const other = { ...createChain('rep-1', startSans, ['c6', 'Nf3']), id: 'b' }

    expect(pickChainForLine([current, other], current, ['c6'])?.id).toBe('b')
    expect(pickChainForLine([current, other], current, ['c6', 'Nf3'])?.id).toBe('b')
  })

  it('keeps the open chain while the line still belongs to it', () => {
    const current = { ...createChain('rep-1', startSans, ['e6', 'Nc3', 'Nf6']), id: 'a' }
    const other = { ...createChain('rep-1', startSans, ['c6', 'Nf3']), id: 'b' }

    expect(pickChainForLine([current, other], current, ['e6', 'Nc3'])?.id).toBe('a')
    expect(pickChainForLine([current, other], current, ['e6', 'Nc3', 'Nc6'])?.id).toBe('a')
    expect(pickChainForLine([current, other], current, [])?.id).toBe('a')
  })

  it('keeps the current chain when the line is still a prefix of it', () => {
    const current = { ...createChain('rep-1', startSans, ['e6', 'Nc3', 'Nf6']), id: 'a' }
    const shorter = { ...createChain('rep-1', startSans, ['e6', 'Nc3']), id: 'b' }

    expect(pickChainForLine([current, shorter], current, ['e6', 'Nc3'])?.id).toBe('a')
    expect(pickChainForLine([current, shorter], current, ['e6'])?.id).toBe('a')
  })

  it('prefers an exact existing chain over updating the open chain into a duplicate', () => {
    const current = { ...createChain('rep-1', startSans, ['e6']), id: 'a' }
    const other = { ...createChain('rep-1', startSans, ['e6', 'Nc3']), id: 'b' }

    expect(pickChainForLine([current, other], current, ['e6', 'Nc3'])?.id).toBe('b')
  })

  it('refuses to create or update into a chain that already exists', () => {
    const current = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const other = createChain('rep-1', startSans, ['c6', 'Nf3'])

    expect(saveAction(current, ['c6', 'Nf3'], [current, other])).toBe('saved')
    expect(saveAction(current, ['c6'], [current, other])).toBe('disabled')
    expect(saveAction(current, ['Bf5'], [current, other])).toBe('create')
  })
})
