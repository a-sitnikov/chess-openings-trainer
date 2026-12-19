import { beforeEach, describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { positionKey } from '../../../utils/chess/position'
import { createRepertoire, saveLine, startKey } from '../../../utils/repertoire/tree'
import { clearAppStore } from '../../../utils/storage/db'
import {
  deleteRepertoire,
  getMovesAt,
  listMoves,
  listRepertoires,
  loadCards,
  loadStats,
  saveCards,
  saveRepertoireTree,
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

  it('lists repertoire metadata without loading move rows', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    await saveRepertoireTree(repertoire)

    const loaded = await listRepertoires()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.name).toBe("Queen's Gambit")
    expect(loaded[0]).not.toHaveProperty('nodes')
  })

  it('returns only the moves for one repertoire position', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    saveLine(repertoire, ['d4', 'd5', 'c4', 'c6', 'Nc3'])
    await saveRepertoireTree(repertoire)

    const startMoves = await getMovesAt(repertoire.id, startKey(repertoire))
    expect(startMoves.map((move) => move.san).sort()).toEqual(['c6', 'e6'])
    expect(startMoves.every((move) => move.role === 'opponent')).toBe(true)

    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const userMoves = await getMovesAt(repertoire.id, afterE6)
    expect(userMoves.map((move) => move.san)).toEqual(['Nc3'])
    expect(userMoves[0]?.role).toBe('user')
  })

  it('deletes a repertoire and its move rows', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    await saveRepertoireTree(repertoire)

    await deleteRepertoire(repertoire.id)

    expect(await listRepertoires()).toEqual([])
    expect(await listMoves(repertoire.id)).toEqual([])
  })

  it('keeps repertoires, cards, and explorer cache in one database', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    await saveRepertoireTree(repertoire)
    await saveCards({ [repertoire.id]: {} })
    await saveStats({ misses: 0, failedRetries: 0, solves: 0, hints: 0 })

    const names = (await indexedDB.databases()).map((db) => db.name).filter(Boolean)
    expect(names).toEqual(['openings-trainer'])
  })

  it('round-trips cards and stats', async () => {
    await saveCards({
      rep1: {
        pos: { key: 'pos', rank: 2, ease: 2.5, intervalDays: 3, dueAt: 10, reps: 2, lapses: 0 },
      },
    })
    await saveStats({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })

    expect(await loadCards()).toEqual({
      rep1: {
        pos: { key: 'pos', rank: 2, ease: 2.5, intervalDays: 3, dueAt: 10, reps: 2, lapses: 0 },
      },
    })
    expect(await loadStats()).toEqual({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })
  })
})
