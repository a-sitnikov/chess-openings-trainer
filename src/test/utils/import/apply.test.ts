import { beforeEach, describe, expect, it } from 'vitest'
import { applyImport } from 'src/utils/import/apply'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import {
  listAllChains,
  listRepertoires,
  loadCards,
  loadStats,
  putChain,
  putRepertoire,
  saveCards,
  saveStats,
} from 'src/utils/storage/local'

describe('applyImport', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('upserts imported repertoires and chains and keeps local-only data', async () => {
    const localOnly = createRepertoire({
      name: 'Local',
      color: 'white',
      startSans: ['e4'],
    })
    const shared = createRepertoire({
      name: 'Old name',
      color: 'black',
      startSans: ['d4'],
    })
    const localChain = createChain(shared.id, shared.startSans, ['d5'])
    await putRepertoire(localOnly)
    await putRepertoire(shared)
    await putChain(createChain(localOnly.id, localOnly.startSans, ['e5']))
    await putChain(localChain)

    const importedShared = { ...shared, name: 'New name' }
    const importedChain = createChain(shared.id, importedShared.startSans, ['Nf6'])
    const importedNew = createRepertoire({
      name: 'Imported',
      color: 'white',
      startSans: ['c4'],
    })

    await applyImport(
      {
        repertoire: {
          repertoires: [importedShared, importedNew],
          chains: [importedChain, createChain(importedNew.id, importedNew.startSans, ['e6'])],
        },
        trainProgress: null,
      },
      { repertoire: true, trainProgress: false },
    )

    expect(await listRepertoires()).toEqual(
      expect.arrayContaining([
        { ...localOnly, total: 1 },
        { ...importedShared, total: 2 },
        { ...importedNew, total: 1 },
      ]),
    )
    expect(await listAllChains()).toEqual(
      expect.arrayContaining([
        createChain(localOnly.id, localOnly.startSans, ['e5']),
        localChain,
        importedChain,
        createChain(importedNew.id, importedNew.startSans, ['e6']),
      ]),
    )
  })

  it('merges cards, replaces stats, and skips cards for missing repertoires', async () => {
    const local = createRepertoire({
      name: 'Local',
      color: 'white',
      startSans: ['e4'],
    })
    const localChain = createChain(local.id, local.startSans, ['e5'])
    const kept = { ...createCard(localChain.sans, 10), rank: 2 }
    await putRepertoire(local)
    await putChain(localChain)
    await saveCards({
      [local.id]: {
        [localChain.sans]: kept,
        'c5 ': createCard('c5 ', 10),
      },
    })
    await saveStats({ misses: 9, failedRetries: 9, solves: 9, hints: 9 })

    const importedCard = { ...createCard(localChain.sans, 20), rank: 4 }
    await applyImport(
      {
        repertoire: null,
        trainProgress: {
          cards: {
            [local.id]: { [localChain.sans]: importedCard },
            missing: { 'e5 ': createCard('e5 ', 10) },
          },
          stats: { misses: 1, failedRetries: 2, solves: 3, hints: 4 },
        },
      },
      { repertoire: false, trainProgress: true },
    )

    expect(await loadCards()).toEqual({
      [local.id]: {
        [localChain.sans]: importedCard,
        'c5 ': createCard('c5 ', 10),
      },
    })
    expect(await loadStats()).toEqual({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })
  })
})
