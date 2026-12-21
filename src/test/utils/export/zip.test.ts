import { strFromU8, unzipSync } from 'fflate'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildExportZip, exportFilename } from 'src/utils/export/zip'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import { clearAppStore } from 'src/utils/storage/db'
import { putChain, putRepertoire } from 'src/utils/storage/local'

describe('export zip', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('formats the local datetime filename without a timezone', () => {
    expect(exportFilename(new Date(2026, 11, 21, 16, 8, 12))).toBe(
      'chess-opening-trainer-data-2026-12-21-160812.zip',
    )
  })

  it('packs only the selected JSON files', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    const both = unzipSync(await buildExportZip({ repertoire: true, trainProgress: true }))
    expect(Object.keys(both).sort()).toEqual(['repertoire.json', 'train-progress.json'])
    expect(JSON.parse(strFromU8(both['repertoire.json']!)).repertoires).toHaveLength(1)

    const repertoireOnly = unzipSync(await buildExportZip({ repertoire: true, trainProgress: false }))
    expect(Object.keys(repertoireOnly)).toEqual(['repertoire.json'])

    const trainOnly = unzipSync(await buildExportZip({ repertoire: false, trainProgress: true }))
    expect(Object.keys(trainOnly)).toEqual(['train-progress.json'])
  })
})
