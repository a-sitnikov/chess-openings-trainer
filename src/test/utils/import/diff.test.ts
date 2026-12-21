import { describe, expect, it } from 'vitest'
import { diffImportedRepertoire } from 'src/utils/import/diff'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'

describe('diffImportedRepertoire', () => {
  it('marks an unknown repertoire as new', () => {
    const imported = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    expect(diffImportedRepertoire(imported, [], undefined, [])).toEqual({ isNew: true })
  })

  it('counts new and edited chains for an existing repertoire', () => {
    const local = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const imported = { ...local, startSans: ['d4', 'd5', 'c4'] }
    const unchanged = createChain(local.id, local.startSans, ['e6', 'Nc3'])
    const editedLocal = createChain(local.id, local.startSans, ['c6', 'Nc3'])
    const editedImported = { ...editedLocal, lastFen: `${editedLocal.lastFen} ` }
    const added = createChain(local.id, local.startSans, ['Nf6', 'Nc3'])

    expect(
      diffImportedRepertoire(
        imported,
        [unchanged, editedImported, added],
        local,
        [unchanged, editedLocal],
      ),
    ).toEqual({ isNew: false, edited: 1, added: 1 })
  })

  it('counts a start-line change as edited for every shared chain', () => {
    const local = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const imported = { ...local, startSans: ['d4', 'Nf6', 'c4'] }
    const chain = createChain(local.id, local.startSans, ['e6', 'Nc3'])

    expect(diffImportedRepertoire(imported, [chain], local, [chain])).toEqual({
      isNew: false,
      edited: 1,
      added: 0,
    })
  })
})
