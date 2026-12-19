import { movesFromTree, repertoireMeta, treeFromMoves } from '../repertoire/persist'
import type { MoveRow, Repertoire, RepertoireMeta } from '../repertoire/types'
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
  await repsDb.transaction('rw', repsDb.repertoires, repsDb.moves, async () => {
    await repsDb.repertoires.delete(id)
    await repsDb.moves.where('repertoireId').equals(id).delete()
  })
}

export async function getMovesAt(repertoireId: string, fenKey: string): Promise<MoveRow[]> {
  return repsDb.moves.where('[repertoireId+fenKey]').equals([repertoireId, fenKey]).toArray()
}

export async function listMoves(repertoireId: string): Promise<MoveRow[]> {
  return repsDb.moves.where('repertoireId').equals(repertoireId).toArray()
}

export async function replaceMoves(repertoireId: string, rows: MoveRow[]): Promise<void> {
  await repsDb.transaction('rw', repsDb.moves, async () => {
    await repsDb.moves.where('repertoireId').equals(repertoireId).delete()
    if (rows.length > 0) await repsDb.moves.bulkPut(rows)
  })
}

export async function saveRepertoireTree(repertoire: Repertoire): Promise<void> {
  await putRepertoire(repertoire)
  await replaceMoves(repertoire.id, movesFromTree(repertoire))
}

export async function loadRepertoireTree(id: string): Promise<Repertoire | undefined> {
  const meta = await getRepertoire(id)
  if (!meta) return undefined
  return treeFromMoves(meta, await listMoves(id))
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
