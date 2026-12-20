import Dexie, { type Table } from 'dexie'
import { chainMoves, chainSans } from '../repertoire/chains'
import type { Chain, RepertoireMeta } from '../repertoire/types'

export class AppDatabase extends Dexie {
  kv!: Table<unknown, string>
  explorerCache!: Table<unknown, string>
  repertoires!: Table<RepertoireMeta, string>
  chains!: Table<Chain, string>

  constructor() {
    super('openings-trainer')
    this.version(3).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      moves: '[repertoireId+fenKey+san], [repertoireId+fenKey], repertoireId',
    })
    this.version(4).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      chains: 'id, repertoireId',
      moves: null,
    })
    this.version(5)
      .stores({
        kv: '',
        'explorer-cache': '',
        repertoires: 'id',
        chains: 'id, repertoireId, [repertoireId+sansKey]',
      })
      .upgrade(async (tx) => {
        await tx
          .table('chains')
          .toCollection()
          .modify((chain: { sans?: string | string[]; sansKey?: string }) => {
            chain.sansKey = legacyMoves(chain.sans).join(' ')
          })
      })
    this.version(6)
      .stores({
        kv: '',
        'explorer-cache': '',
        repertoires: 'id',
        chains: 'id, repertoireId, [repertoireId+sans]',
      })
      .upgrade(async (tx) => {
        await tx
          .table('chains')
          .toCollection()
          .modify((chain: { sans?: string | string[]; sansKey?: string }) => {
            chain.sans = chainSans(legacyMoves(chain.sans, chain.sansKey))
            delete chain.sansKey
          })
      })
    this.explorerCache = this.table('explorer-cache')
  }
}

function legacyMoves(sans?: string | string[], sansKey?: string): string[] {
  if (Array.isArray(sans)) return sans
  if (typeof sans === 'string' && sans) return chainMoves(sans)
  if (sansKey) return chainMoves(sansKey)
  return []
}

export const repsDb = new AppDatabase()

export async function clearRepsStore(): Promise<void> {
  await repsDb.transaction(
    'rw',
    repsDb.kv,
    repsDb.explorerCache,
    repsDb.repertoires,
    repsDb.chains,
    async () => {
      await repsDb.kv.clear()
      await repsDb.explorerCache.clear()
      await repsDb.repertoires.clear()
      await repsDb.chains.clear()
    },
  )
}
