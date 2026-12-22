import type { Migration } from './types'

export const migration: Migration = {
  version: 12,
  stores: {
    kv: '',
    'explorer-cache': '',
    'opening-names': '',
    repertoires: 'id',
    chains: '[repertoireId+sans], repertoireId',
  },
  upgrade: async (tx) => {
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
  },
}
