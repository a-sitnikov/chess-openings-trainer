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
  return repsDb.repertoires.toArray()
}

export async function getRepertoire(id: string): Promise<RepertoireMeta | undefined> {
  return repsDb.repertoires.get(id)
}

export async function putRepertoire(meta: RepertoireMeta): Promise<void> {
  await repsDb.repertoires.put(repertoireMeta(meta))
}

export async function deleteRepertoire(id: string): Promise<void> {
  await repsDb.transaction('rw', repsDb.repertoires, repsDb.chains, async () => {
    await repsDb.repertoires.delete(id)
    await repsDb.chains.where('repertoireId').equals(id).delete()
  })
}

export async function listChains(repertoireId: string): Promise<Chain[]> {
  const chains = await repsDb.chains.where('repertoireId').equals(repertoireId).toArray()
  return chains.map(normalizeChain)
}

export async function listChainsByPrefix(repertoireId: string, sans: string[]): Promise<Chain[]> {
  const prefix = chainSans(sans)
  if (!prefix) return listChains(repertoireId)
  const chains = await repsDb.chains
    .where('[repertoireId+sans]')
    .between([repertoireId, prefix], [repertoireId, `${prefix}\uffff`], true, true)
    .toArray()
  return chains.map(normalizeChain).filter((chain) => chain.sans.startsWith(prefix))
}

export async function getChain(id: string): Promise<Chain | undefined> {
  const chain = await repsDb.chains.get(id)
  return chain ? normalizeChain(chain) : undefined
}

export async function putChain(chain: Chain): Promise<void> {
  await repsDb.chains.put({
    id: chain.id,
    repertoireId: chain.repertoireId,
    sans: chainSans(chainMoves(chain.sans)),
    lastFen: chain.lastFen,
  })
}

export async function deleteChain(id: string): Promise<void> {
  await repsDb.chains.delete(id)
}

function normalizeChain(chain: Chain): Chain {
  return {
    id: chain.id,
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
