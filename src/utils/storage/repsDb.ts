import Dexie, { type Table } from 'dexie'
import type { MoveRow, RepertoireMeta } from '../repertoire/types'

export class AppDatabase extends Dexie {
  kv!: Table<unknown, string>
  explorerCache!: Table<unknown, string>
  repertoires!: Table<RepertoireMeta, string>
  moves!: Table<MoveRow, [string, string, string]>

  constructor() {
    super('openings-trainer')
    this.version(3).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      moves: '[repertoireId+fenKey+san], [repertoireId+fenKey], repertoireId',
    })
    this.explorerCache = this.table('explorer-cache')
  }
}

export const repsDb = new AppDatabase()

export async function clearRepsStore(): Promise<void> {
  await repsDb.transaction(
    'rw',
    repsDb.kv,
    repsDb.explorerCache,
    repsDb.repertoires,
    repsDb.moves,
    async () => {
      await repsDb.kv.clear()
      await repsDb.explorerCache.clear()
      await repsDb.repertoires.clear()
      await repsDb.moves.clear()
    },
  )
}
