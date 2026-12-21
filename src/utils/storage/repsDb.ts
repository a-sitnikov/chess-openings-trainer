import Dexie, { type Table } from 'dexie'
import { chainMoves, chainSans } from '../repertoire/chains'
import type { Chain, RepertoireMeta } from '../repertoire/types'
import type { SrsCard } from '../srs/schedule'

const SRS_KEY = 'openings-trainer:srs'

export class AppDatabase extends Dexie {
  kv!: Table<unknown, string>
  explorerCache!: Table<unknown, string>
  openingNames!: Table<string | null, string>
  repertoires!: Table<RepertoireMeta, string>
  chains!: Table<Chain, [string, string]>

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
    this.version(7)
      .stores({
        kv: '',
        'explorer-cache': '',
        repertoires: 'id',
        chains: 'id, repertoireId, [repertoireId+sans]',
        sansChains: '[repertoireId+sans], repertoireId',
      })
      .upgrade(async (tx) => {
        const stored = (await tx.table('chains').toArray()) as Array<
          Chain & { id?: string; sans?: string | string[]; sansKey?: string }
        >
        const idToSans = new Map<string, { repertoireId: string; sans: string }>()
        const nextChains: Chain[] = stored.map((chain) => {
          const sans = chainSans(legacyMoves(chain.sans, chain.sansKey))
          if (chain.id) idToSans.set(chain.id, { repertoireId: chain.repertoireId, sans })
          return {
            repertoireId: chain.repertoireId,
            sans,
            lastFen: chain.lastFen,
          }
        })
        await tx.table('sansChains').bulkPut(nextChains)

        const storedCards = (await tx.table('kv').get(SRS_KEY)) as
          | Record<string, Record<string, SrsCard>>
          | undefined
        if (!storedCards) return
        const nextCards: Record<string, Record<string, SrsCard>> = {}
        for (const [repertoireId, cards] of Object.entries(storedCards)) {
          nextCards[repertoireId] = {}
          for (const [key, card] of Object.entries(cards)) {
            const mapped = idToSans.get(key)
            const sans = mapped?.repertoireId === repertoireId ? mapped.sans : key
            nextCards[repertoireId][sans] = { ...card, key: sans }
          }
        }
        await tx.table('kv').put(nextCards, SRS_KEY)
      })
    this.version(8).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      chains: null,
      sansChains: '[repertoireId+sans], repertoireId',
    })
    this.version(9)
      .stores({
        kv: '',
        'explorer-cache': '',
        repertoires: 'id',
        chains: '[repertoireId+sans], repertoireId',
        sansChains: '[repertoireId+sans], repertoireId',
      })
      .upgrade(async (tx) => {
        await tx.table('chains').bulkPut(await tx.table('sansChains').toArray())
      })
    this.version(10).stores({
      kv: '',
      'explorer-cache': '',
      repertoires: 'id',
      chains: '[repertoireId+sans], repertoireId',
      sansChains: null,
    })
    this.version(11).stores({
      kv: '',
      'explorer-cache': '',
      'opening-names': '',
      repertoires: 'id',
      chains: '[repertoireId+sans], repertoireId',
    })
    this.version(12)
      .stores({
        kv: '',
        'explorer-cache': '',
        'opening-names': '',
        repertoires: 'id',
        chains: '[repertoireId+sans], repertoireId',
      })
      .upgrade(async (tx) => {
        const chains = (await tx.table('chains').toArray()) as Array<{ repertoireId: string }>
        const totals = new Map<string, number>()
        for (const chain of chains) {
          totals.set(chain.repertoireId, (totals.get(chain.repertoireId) ?? 0) + 1)
        }
        await tx
          .table('repertoires')
          .toCollection()
          .modify((repertoire: { id: string; total?: number }) => {
            repertoire.total = totals.get(repertoire.id) ?? 0
          })
      })
    this.explorerCache = this.table('explorer-cache')
    this.openingNames = this.table('opening-names')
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
