import type { Repertoire } from '../repertoire/types'
import type { SrsCard } from '../srs/schedule'
import { readKv, writeKv } from './db'

export interface CachedExplorerMove {
  uci: string
  san: string
  games: number
}

const REPERTOIRES_KEY = 'openings-trainer:repertoires'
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

export async function loadRepertoires(): Promise<Repertoire[]> {
  const loaded = (await readKv<Array<Repertoire & { n?: number }>>(REPERTOIRES_KEY)) ?? []
  return loaded.map((item) => {
    const repertoire = { ...item }
    delete repertoire.n
    return repertoire
  })
}

export async function saveRepertoires(repertoires: Repertoire[]): Promise<void> {
  await writeKv(REPERTOIRES_KEY, repertoires)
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
