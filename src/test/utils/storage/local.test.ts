import { beforeEach, describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createChain } from '../../../utils/repertoire/chains'
import { createRepertoire } from '../../../utils/repertoire/chains'
import { clearAppStore } from '../../../utils/storage/db'
import {
  deleteRepertoire,
  listChains,
  listRepertoires,
  loadCards,
  loadStats,
  putChain,
  putRepertoire,
  saveCards,
  saveStats,
} from '../../../utils/storage/local'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('lists repertoire metadata without loading chains', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    const loaded = await listRepertoires()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.name).toBe("Queen's Gambit")
    expect(loaded[0]).not.toHaveProperty('nodes')
    expect(loaded[0]).not.toHaveProperty('sans')
  })

  it('stores a chain with its last position', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    await putRepertoire(repertoire)
    await putChain(chain)

    const loaded = await listChains(repertoire.id)
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.sans).toEqual(['e6', 'Nc3'])
    expect(loaded[0]?.lastFen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
  })

  it('returns only the chains for one repertoire', async () => {
    const first = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const second = createRepertoire({
      name: 'Sicilian',
      color: 'black',
      startSans: ['e4', 'c5'],
    })
    await putRepertoire(first)
    await putRepertoire(second)
    await putChain(createChain(first.id, first.startSans, ['e6', 'Nc3']))
    await putChain(createChain(first.id, first.startSans, ['c6', 'Nc3']))
    await putChain(createChain(second.id, second.startSans, ['Nf3', 'd6']))

    const loaded = await listChains(first.id)
    expect(loaded.map((chain) => chain.sans.join(' ')).sort()).toEqual(['c6 Nc3', 'e6 Nc3'])
  })

  it('deletes a repertoire and its chains', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    await deleteRepertoire(repertoire.id)

    expect(await listRepertoires()).toEqual([])
    expect(await listChains(repertoire.id)).toEqual([])
  })

  it('keeps repertoires, cards, and explorer cache in one database', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))
    await saveCards({ [repertoire.id]: {} })
    await saveStats({ misses: 0, failedRetries: 0, solves: 0, hints: 0 })

    const names = (await indexedDB.databases()).map((db) => db.name).filter(Boolean)
    expect(names).toEqual(['openings-trainer'])
  })

  it('round-trips cards and stats', async () => {
    await saveCards({
      rep1: {
        chain: { key: 'chain', rank: 2, ease: 2.5, intervalDays: 3, dueAt: 10, reps: 2, lapses: 0 },
      },
    })
    await saveStats({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })

    expect(await loadCards()).toEqual({
      rep1: {
        chain: { key: 'chain', rank: 2, ease: 2.5, intervalDays: 3, dueAt: 10, reps: 2, lapses: 0 },
      },
    })
    expect(await loadStats()).toEqual({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })
  })
})
