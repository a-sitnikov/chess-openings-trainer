import { afterEach, describe, expect, it, vi } from 'vitest'
import { Chess } from 'chess.js'
import {
  chainFromInitial,
  chainLastFen,
  chainMoves,
  chainMovesOnLine,
  chainSans,
  createChain,
  currentChainMove,
  nextChainMoves,
  pickChainForLine,
  pickDueChain,
  pickEditChain,
  saveAction,
} from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

const startSans = ['d4', 'd5', 'c4']
const lineSans = ['e6', 'Nc3', 'Nf6']
const whiteSide = { color: 'white' as const, startSans }

afterEach(() => {
  vi.restoreAllMocks()
})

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
    expect(saveAction(null, ['e6', 'Nc3'], [], whiteSide)).toBe('create')
  })

  it('marks the line saved when it matches the open chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, lineSans, [], whiteSide)).toBe('saved')
  })

  it('disables save when the line is a prefix of the open chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3'], [], whiteSide)).toBe('disabled')
    expect(saveAction(chain, [], [], whiteSide)).toBe('disabled')
  })

  it('updates when the last move changes', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3', 'Nc6'], [], whiteSide)).toBe('update')
  })

  it('updates when the line extends past the last move', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nc3', 'Nf6', 'Nf3'], [], whiteSide)).toBe('update')
  })

  it('updates when a middle move on my turn changes', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['e6', 'Nf3'], [chain], whiteSide)).toBe('update')
  })

  it('creates a new chain when a middle opponent move changes', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(saveAction(chain, ['c6', 'Nc3'], [chain], whiteSide)).toBe('create')
  })

  it('updates when the new line would add a second move on my turn', () => {
    const chain = createChain('rep-1', startSans, ['e6', 'Nc3'])

    expect(saveAction(null, ['e6', 'Nf3'], [chain], whiteSide)).toBe('update')
  })

  it('updates a Black repertoire when my first move changes', () => {
    const blackStart = ['d4']
    const chain = createChain('rep-1', blackStart, ['d5', 'c4'])

    expect(
      saveAction(chain, ['Nf6', 'c4'], [chain], { color: 'black', startSans: blackStart }),
    ).toBe('update')
  })

  it('returns null when Edit opens with no requested line', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(chainFromInitial([chain], [])).toBeNull()
  })

  it('opens the exact requested chain for Edit', () => {
    const exact = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const longer = createChain('rep-1', startSans, ['e6', 'Nc3', 'Nf6'])

    expect(chainFromInitial([longer, exact], ['e6', 'Nc3'])?.sans).toBe(exact.sans)
  })

  it('opens the first matching chain when the requested line is only a prefix', () => {
    const first = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const second = createChain('rep-1', startSans, ['e6', 'Nf3'])

    expect(chainFromInitial([first, second], ['e6'])?.sans).toBe(first.sans)
  })

  it('returns null when no chain matches the requested line', () => {
    const chain = createChain('rep-1', startSans, ['e6', 'Nc3'])

    expect(chainFromInitial([chain], ['c6'])).toBeNull()
  })

  it('picks randomly among equally due new chains', () => {
    const first = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const second = createChain('rep-1', startSans, ['c6', 'Nc3'])
    const now = 1_000
    const cards = {
      [first.sans]: createCard(first.sans, now),
      [second.sans]: createCard(second.sans, now),
    }
    const random = vi.spyOn(Math, 'random')

    random.mockReturnValueOnce(0)
    expect(pickDueChain([first, second], cards, now)?.sans).toBe(first.sans)

    random.mockReturnValueOnce(0.99)
    expect(pickDueChain([first, second], cards, now)?.sans).toBe(second.sans)
  })

  it('picks randomly among review chains with the same due date and rank', () => {
    const first = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const second = createChain('rep-1', startSans, ['c6', 'Nc3'])
    const now = 1_000
    const cards = {
      [first.sans]: { ...createCard(first.sans, now), dueAt: now, reps: 1, rank: 1 },
      [second.sans]: { ...createCard(second.sans, now), dueAt: now, reps: 1, rank: 1 },
    }
    const random = vi.spyOn(Math, 'random')

    random.mockReturnValueOnce(0)
    expect(pickDueChain([first, second], cards, now)?.sans).toBe(first.sans)

    random.mockReturnValueOnce(0.99)
    expect(pickDueChain([first, second], cards, now)?.sans).toBe(second.sans)
  })

  it('still prefers the more overdue review chain', () => {
    const later = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const sooner = createChain('rep-1', startSans, ['c6', 'Nc3'])
    const now = 1_000
    const cards = {
      [later.sans]: { ...createCard(later.sans, now), dueAt: now - 100, reps: 1, rank: 1 },
      [sooner.sans]: { ...createCard(sooner.sans, now), dueAt: now - 500, reps: 1, rank: 1 },
    }

    expect(pickDueChain([later, sooner], cards, now)?.sans).toBe(sooner.sans)
  })

  it('opens the due chain for Edit', () => {
    const due = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const later = createChain('rep-1', startSans, ['c6', 'Nc3'])
    const now = 1_000
    const cards = {
      [due.sans]: { ...createCard(due.sans, now), dueAt: now },
      [later.sans]: { ...createCard(later.sans, now), dueAt: now + 10_000, reps: 1, rank: 1 },
    }

    expect(pickEditChain([later, due], cards, now)?.sans).toBe(due.sans)
  })

  it('falls back to the earliest chain when none are due', () => {
    const first = createChain('rep-1', startSans, ['e6'])
    const second = createChain('rep-1', startSans, ['c6'])
    const now = 1_000
    const cards = {
      [first.sans]: { ...createCard(first.sans, now), dueAt: now + 20_000, reps: 1, rank: 2 },
      [second.sans]: { ...createCard(second.sans, now), dueAt: now + 5_000, reps: 1, rank: 1 },
    }

    expect(pickEditChain([first, second], cards, now)?.sans).toBe(second.sans)
  })

  it('switches to the chain that already contains the played line', () => {
    const current = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const other = createChain('rep-1', startSans, ['c6', 'Nf3'])

    expect(pickChainForLine([current, other], current, ['c6'])?.sans).toBe(other.sans)
    expect(pickChainForLine([current, other], current, ['c6', 'Nf3'])?.sans).toBe(other.sans)
  })

  it('keeps the open chain while the line still belongs to it', () => {
    const current = createChain('rep-1', startSans, ['e6', 'Nc3', 'Nf6'])
    const other = createChain('rep-1', startSans, ['c6', 'Nf3'])

    expect(pickChainForLine([current, other], current, ['e6', 'Nc3'])?.sans).toBe(current.sans)
    expect(pickChainForLine([current, other], current, ['e6', 'Nc3', 'Nc6'])?.sans).toBe(current.sans)
    expect(pickChainForLine([current, other], current, [])?.sans).toBe(current.sans)
  })

  it('keeps the current chain when the line is still a prefix of it', () => {
    const current = createChain('rep-1', startSans, ['e6', 'Nc3', 'Nf6'])
    const shorter = createChain('rep-1', startSans, ['e6', 'Nc3'])

    expect(pickChainForLine([current, shorter], current, ['e6', 'Nc3'])?.sans).toBe(current.sans)
    expect(pickChainForLine([current, shorter], current, ['e6'])?.sans).toBe(current.sans)
  })

  it('prefers an exact existing chain over updating the open chain into a duplicate', () => {
    const current = createChain('rep-1', startSans, ['e6'])
    const other = createChain('rep-1', startSans, ['e6', 'Nc3'])

    expect(pickChainForLine([current, other], current, ['e6', 'Nc3'])?.sans).toBe(other.sans)
  })

  it('refuses to create or update into a chain that already exists', () => {
    const current = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const other = createChain('rep-1', startSans, ['c6', 'Nf3'])

    expect(saveAction(current, ['c6', 'Nf3'], [current, other], whiteSide)).toBe('saved')
    expect(saveAction(current, ['c6'], [current, other], whiteSide)).toBe('disabled')
    expect(saveAction(current, ['Bf5'], [current, other], whiteSide)).toBe('create')
  })

  it('returns the next chain move while the line still follows the chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(currentChainMove(chain, [])).toBe('e6')
    expect(currentChainMove(chain, ['e6'])).toBe('Nc3')
    expect(currentChainMove(chain, lineSans)).toBeUndefined()
    expect(currentChainMove(chain, ['c6'])).toBeUndefined()
    expect(currentChainMove(null, ['e6'])).toBeUndefined()
  })

  it('returns the chain moves while the line still follows the chain', () => {
    const chain = createChain('rep-1', startSans, lineSans)

    expect(chainMovesOnLine(chain, [])).toEqual(lineSans)
    expect(chainMovesOnLine(chain, ['e6', 'Nc3'])).toEqual(lineSans)
    expect(chainMovesOnLine(chain, lineSans)).toEqual(lineSans)
    expect(chainMovesOnLine(chain, ['e6', 'Nc3', 'Nf6', 'Nf3'])).toBeNull()
    expect(chainMovesOnLine(chain, ['c6'])).toBeNull()
    expect(chainMovesOnLine(null, ['e6'])).toBeNull()
  })

  it('lists the next saved moves from chains that match the line', () => {
    const first = createChain('rep-1', startSans, ['e6', 'Nc3'])
    const second = createChain('rep-1', startSans, ['c6', 'Nf3'])
    const branch = createChain('rep-1', startSans, ['e6', 'Nf3'])

    expect(nextChainMoves([first, second, branch], []).sort()).toEqual(['c6', 'e6'])
    expect(nextChainMoves([first, second, branch], ['e6']).sort()).toEqual(['Nc3', 'Nf3'])
    expect(nextChainMoves([first, second, branch], ['e6', 'Nc3'])).toEqual([])
  })
})
