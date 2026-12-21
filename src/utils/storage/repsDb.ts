import Dexie, { type Table } from 'dexie'
import type { Chain, RepertoireMeta } from '../repertoire/types'

export class AppDatabase extends Dexie {
  kv!: Table<unknown, string>
  explorerCache!: Table<unknown, string>
  openingNames!: Table<string | null, string>
  repertoires!: Table<RepertoireMeta, string>
  chains!: Table<Chain, [string, string]>

  constructor() {
    super('openings-trainer')
    this.version(12).stores({
      kv: '',
      'explorer-cache': '',
      'opening-names': '',
      repertoires: 'id',
      chains: '[repertoireId+sans], repertoireId',
    })
    this.explorerCache = this.table('explorer-cache')
    this.openingNames = this.table('opening-names')
  }
}

export const repsDb = new AppDatabase()

export async function clearRepsStore(): Promise<void> {
  await repsDb.transaction(
    'rw',
    repsDb.kv,
    repsDb.explorerCache,
    repsDb.openingNames,
    repsDb.repertoires,
    repsDb.chains,
    async () => {
      await repsDb.kv.clear()
      await repsDb.explorerCache.clear()
      await repsDb.openingNames.clear()
      await repsDb.repertoires.clear()
      await repsDb.chains.clear()
    },
  )
}
