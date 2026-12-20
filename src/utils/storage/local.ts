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
  return repsDb.chains.where('repertoireId').equals(repertoireId).toArray()
}

export async function getChain(id: string): Promise<Chain | undefined> {
  return repsDb.chains.get(id)
}

export async function putChain(chain: Chain): Promise<void> {
  await repsDb.chains.put({
    id: chain.id,
    repertoireId: chain.repertoireId,
    sans: [...chain.sans],
    lastFen: chain.lastFen,
  })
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
