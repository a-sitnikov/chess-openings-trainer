import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { parseImportZip } from 'src/utils/import/parse'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'

const repertoire = createRepertoire({
  name: "Queen's Gambit",
  color: 'white',
  startSans: ['d4', 'd5', 'c4'],
})
const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
const card = createCard(chain.sans, 10)

function zipOf(files: Record<string, string>): Uint8Array {
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
  )
}

describe('parseImportZip', () => {
  it('reads repertoire and train progress from a valid zip', () => {
    const payload = parseImportZip(
      zipOf({
        'repertoire.json': JSON.stringify({ repertoires: [repertoire], chains: [chain] }),
        'train-progress.json': JSON.stringify({
          cards: { [repertoire.id]: { [chain.sans]: card } },
          stats: { misses: 1, failedRetries: 2, solves: 3, hints: 4 },
        }),
        'notes.txt': 'ignore me',
      }),
    )

    expect(payload.repertoire).toEqual({ repertoires: [repertoire], chains: [chain] })
    expect(payload.trainProgress).toEqual({
      cards: { [repertoire.id]: { [chain.sans]: card } },
      stats: { misses: 1, failedRetries: 2, solves: 3, hints: 4 },
    })
  })

  it('accepts a zip with only one known file', () => {
    expect(
      parseImportZip(
        zipOf({
          'repertoire.json': JSON.stringify({ repertoires: [repertoire], chains: [chain] }),
        }),
      ),
    ).toEqual({
      repertoire: { repertoires: [repertoire], chains: [chain] },
      trainProgress: null,
    })
  })

  it('rejects a non-zip, an empty zip, and invalid known JSON', () => {
    expect(() => parseImportZip(strToU8('not a zip'))).toThrow()
    expect(() => parseImportZip(zipSync({}))).toThrow()
    expect(() =>
      parseImportZip(zipOf({ 'repertoire.json': JSON.stringify({ repertoires: [] }) })),
    ).toThrow()
    expect(() =>
      parseImportZip(
        zipOf({
          'repertoire.json': JSON.stringify({ repertoires: [repertoire], chains: [chain] }),
          'train-progress.json': JSON.stringify({ cards: {} }),
        }),
      ),
    ).toThrow()
  })
})
