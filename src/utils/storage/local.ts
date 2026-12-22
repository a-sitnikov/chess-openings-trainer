import { chainMoves, chainSans } from '../repertoire/chains'
import { repertoireMeta } from '../repertoire/persist'
import type { Chain, RepertoireMeta } from '../repertoire/types'
import type { SrsCard } from '../srs/schedule'
import { readKv, writeKv } from './db'
import { repsDb } from './repsDb'

export interface CachedExplorerMove {
  uci: string
  san: string
  games: number
}

const STATS_KEY = 'openings-trainer:stats'
const SRS_KEY = 'openings-trainer:srs'

export interface TrainerStats {
  misses: number
  failedRetries: number
  solves: number
  hints: number
}

const emptyStats = (): TrainerStats => ({
  misses: 0,
  failedRetries: 0,
  solves: 0,
  hints: 0,
})

export async function listRepertoires(): Promise<RepertoireMeta[]> {
  return (await repsDb.repertoires.toArray()).map(normalizeRepertoire)
}

export async function getRepertoire(id: string): Promise<RepertoireMeta | undefined> {
  const repertoire = await repsDb.repertoires.get(id)
  return repertoire ? normalizeRepertoire(repertoire) : undefined
}

export async function putRepertoire(meta: RepertoireMeta): Promise<void> {
  const existing = await repsDb.repertoires.get(meta.id)
  await repsDb.repertoires.put(
    repertoireMeta({
      ...meta,
      total: existing?.total ?? meta.total ?? 0,
    }),
  )
}

export async function deleteRepertoire(id: string): Promise<void> {
  await repsDb.transaction('rw', repsDb.repertoires, repsDb.chains, async () => {
    await repsDb.repertoires.delete(id)
    await repsDb.chains.where('repertoireId').equals(id).delete()
  })
}

export async function listChains(repertoireId: string): Promise<Chain[]> {
  return (await repsDb.chains.where('repertoireId').equals(repertoireId).toArray()).map(normalizeChain)
}

export async function listAllChains(): Promise<Chain[]> {
  return (await repsDb.chains.toArray()).map(normalizeChain)
}

export async function listChainsByPrefix(repertoireId: string, sans: string[]): Promise<Chain[]> {
  const prefix = chainSans(sans)
  if (!prefix) return listChains(repertoireId)
  return (
    await repsDb.chains
      .where('[repertoireId+sans]')
      .between([repertoireId, prefix], [repertoireId, `${prefix}\uffff`], true, true)
      .toArray()
  )
    .map(normalizeChain)
    .filter((chain) => chain.sans.startsWith(prefix))
}

export async function putChain(chain: Chain): Promise<void> {
  const stored = {
    repertoireId: chain.repertoireId,
    sans: chainSans(chainMoves(chain.sans)),
    lastFen: chain.lastFen,
  }
  await repsDb.transaction('rw', repsDb.chains, repsDb.repertoires, async () => {
    await repsDb.chains.put(stored)
    await refreshRepertoireTotal(stored.repertoireId)
  })
}

export async function deleteChain(repertoireId: string, sans: string): Promise<void> {
  await repsDb.transaction('rw', repsDb.chains, repsDb.repertoires, async () => {
    await repsDb.chains.delete([repertoireId, chainSans(chainMoves(sans))])
    await refreshRepertoireTotal(repertoireId)
  })
}

async function refreshRepertoireTotal(repertoireId: string): Promise<void> {
  const repertoire = await repsDb.repertoires.get(repertoireId)
  if (!repertoire) return
  await repsDb.repertoires.put({
    ...normalizeRepertoire(repertoire),
    total: await repsDb.chains.where('repertoireId').equals(repertoireId).count(),
  })
}

function normalizeRepertoire(repertoire: RepertoireMeta): RepertoireMeta {
  return {
    ...repertoireMeta(repertoire),
    total: repertoire.total ?? 0,
  }
}

function normalizeChain(chain: Chain): Chain {
  return {
    repertoireId: chain.repertoireId,
    sans: chainSans(chainMoves(chain.sans)),
    lastFen: chain.lastFen,
  }
}

export async function loadStats(): Promise<TrainerStats> {
  return { ...emptyStats(), ...((await readKv<Partial<TrainerStats>>(STATS_KEY)) ?? {}) }
}

export async function saveStats(stats: TrainerStats): Promise<void> {
  await writeKv(STATS_KEY, stats)
}

export async function loadCards(): Promise<Record<string, Record<string, SrsCard>>> {
  return (await readKv<Record<string, Record<string, SrsCard>>>(SRS_KEY)) ?? {}
}

export async function saveCards(cards: Record<string, Record<string, SrsCard>>): Promise<void> {
  await writeKv(SRS_KEY, cards)
}

