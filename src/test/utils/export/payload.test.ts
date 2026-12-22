import { beforeEach, describe, expect, it } from 'vitest'
import { loadRepertoireExport, loadTrainProgressExport } from 'src/utils/export/payload'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import { putChain, putRepertoire, saveCards, saveStats } from 'src/utils/storage/local'

describe('export payload', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('exports repertoire metadata and chains', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    await putRepertoire(repertoire)
    await putChain(chain)

    expect(await loadRepertoireExport()).toEqual({
      repertoires: [{ ...repertoire, total: 1 }],
      chains: [chain],
    })
  })

  it('exports live train cards and stats, and drops abandoned paths', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const live = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    await putRepertoire(repertoire)
    await putChain(live)
    await saveCards({
      [repertoire.id]: {
        [live.sans]: { ...createCard(live.sans, 10), rank: 2 },
        'c6 Nc3 ': createCard('c6 Nc3 ', 10),
      },
      'deleted-rep': {
        'e6 Nc3 ': createCard('e6 Nc3 ', 10),
      },
    })
    await saveStats({ misses: 1, failedRetries: 2, solves: 3, hints: 4 })

    expect(await loadTrainProgressExport()).toEqual({
      cards: {
        [repertoire.id]: {
          [live.sans]: { ...createCard(live.sans, 10), rank: 2 },
        },
      },
      stats: { misses: 1, failedRetries: 2, solves: 3, hints: 4 },
    })
  })
})
