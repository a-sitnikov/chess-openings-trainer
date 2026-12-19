import { beforeEach, describe, expect, it } from 'vitest'
import { createRepertoire, saveLine } from '../../../utils/repertoire/tree'
import { clearAppStore } from '../../../utils/storage/db'
import { loadCards, loadRepertoires, loadStats, saveCards, saveRepertoires, saveStats } from '../../../utils/storage/local'

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('round-trips repertoires in IndexedDB', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    await saveRepertoires([repertoire])

    const loaded = await loadRepertoires()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.name).toBe("Queen's Gambit")
    expect(loaded[0]).not.toHaveProperty('n')
    expect(Object.keys(loaded[0]?.nodes ?? {}).length).toBeGreaterThan(1)
  })

  it('drops a leftover n field from stored repertoires', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await saveRepertoires([{ ...repertoire, n: 8 } as typeof repertoire & { n: number }])

    const loaded = await loadRepertoires()
    expect(loaded[0]).not.toHaveProperty('n')
    expect(loaded[0]?.name).toBe("Queen's Gambit")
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
