import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createChain } from 'src/utils/repertoire/chains'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { clearAppStore } from 'src/utils/storage/db'
import {
  deleteChain,
  deleteRepertoire,
  getRepertoire,
  listChains,
  listChainsByPrefix,
  listRepertoires,
  loadCards,
  loadStats,
  putChain,
  putRepertoire,
  saveCards,
  saveStats,
} from 'src/utils/storage/local'
import { repsDb } from 'src/utils/storage/repsDb'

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
    expect(loaded[0]?.total).toBe(1)
    expect(loaded[0]).not.toHaveProperty('nodes')
    expect(loaded[0]).not.toHaveProperty('sans')
  })

  it('updates the stored total when a chain is saved or deleted', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    await putRepertoire(repertoire)

    expect((await getRepertoire(repertoire.id))?.total).toBe(0)

    await putChain(first)
    expect((await getRepertoire(repertoire.id))?.total).toBe(1)

    await putChain(second)
    expect((await getRepertoire(repertoire.id))?.total).toBe(2)

    await putChain(first)
    expect((await getRepertoire(repertoire.id))?.total).toBe(2)

    await putRepertoire({ ...repertoire, name: 'Slav Defense' })
    expect((await getRepertoire(repertoire.id))?.total).toBe(2)

    await deleteChain(repertoire.id, first.sans)
    expect((await getRepertoire(repertoire.id))?.total).toBe(1)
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
    expect(loaded[0]?.sans).toBe('e6 Nc3 ')
    expect(loaded[0]).not.toHaveProperty('id')
    expect(loaded[0]).not.toHaveProperty('sansKey')
    expect(loaded[0]?.lastFen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
  })

  it('selects chains whose sans starts with the given moves', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nf3', 'Nf6']))
    await putChain(createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3']))

    const fromStart = await listChainsByPrefix(repertoire.id, [])
    const afterE6 = await listChainsByPrefix(repertoire.id, ['e6'])
    const afterE6Nc3 = await listChainsByPrefix(repertoire.id, ['e6', 'Nc3'])

    expect(fromStart.map((chain) => chain.sans).sort()).toEqual([
      'c6 Nc3 ',
      'e6 Nc3 ',
      'e6 Nf3 Nf6 ',
    ])
    expect(afterE6.map((chain) => chain.sans).sort()).toEqual(['e6 Nc3 ', 'e6 Nf3 Nf6 '])
    expect(afterE6Nc3.map((chain) => chain.sans)).toEqual(['e6 Nc3 '])
  })

  it('converts array sans to a trailing-space string', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    repsDb.close()
    await Dexie.delete('openings-trainer')

    const legacy = new Dexie('openings-trainer')
    legacy.version(4).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      chains: 'id, repertoireId',
    })
    await legacy.table('repertoires').put(repertoire)
    await legacy.table('chains').put({
      id: 'legacy-chain',
      repertoireId: repertoire.id,
      sans: ['e6', 'Nc3'],
      lastFen: fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    })
    legacy.close()

    await repsDb.open()
    const loaded = await listChains(repertoire.id)
    expect(loaded[0]?.sans).toBe('e6 Nc3 ')
    expect(loaded[0]).not.toHaveProperty('sansKey')
    expect((await listChainsByPrefix(repertoire.id, ['e6'])).map((chain) => chain.sans)).toEqual([
      'e6 Nc3 ',
    ])
    expect(loaded[0]).not.toHaveProperty('id')
  })

  it('keys chains and cards by sans', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    repsDb.close()
    await Dexie.delete('openings-trainer')

    const legacy = new Dexie('openings-trainer')
    legacy.version(6).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      chains: 'id, repertoireId, [repertoireId+sans]',
    })
    await legacy.table('repertoires').put(repertoire)
    await legacy.table('chains').put({
      id: 'legacy-chain',
      repertoireId: repertoire.id,
      sans: 'e6 Nc3 ',
      lastFen: fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
    })
    await legacy.table('kv').put(
      {
        [repertoire.id]: {
          'legacy-chain': {
            key: 'legacy-chain',
            rank: 2,
            ease: 2.5,
            intervalDays: 3,
            dueAt: 10,
            reps: 2,
            lapses: 0,
          },
        },
      },
      'openings-trainer:srs',
    )
    legacy.close()

    await repsDb.open()
    const loaded = await listChains(repertoire.id)
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.sans).toBe('e6 Nc3 ')
    expect(loaded[0]).not.toHaveProperty('id')
    expect(await loadCards()).toEqual({
      [repertoire.id]: {
        'e6 Nc3 ': {
          key: 'e6 Nc3 ',
          rank: 2,
          ease: 2.5,
          intervalDays: 3,
          dueAt: 10,
          reps: 2,
          lapses: 0,
        },
      },
    })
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
    expect(loaded.map((chain) => chain.sans).sort()).toEqual(['c6 Nc3 ', 'e6 Nc3 '])
  })

  it('deletes one chain and leaves the others', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const keep = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const remove = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    await putRepertoire(repertoire)
    await putChain(keep)
    await putChain(remove)

    await deleteChain(repertoire.id, remove.sans)

    expect((await listChains(repertoire.id)).map((chain) => chain.sans)).toEqual([keep.sans])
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
