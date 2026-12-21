import { strFromU8, unzipSync } from 'fflate'
import type { RepertoireExport, TrainProgressExport } from 'src/utils/export/payload'
import type { Color } from 'src/utils/chess/position'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import type { TrainerStats } from 'src/utils/storage/local'

export interface ImportPayload {
  repertoire: RepertoireExport | null
  trainProgress: TrainProgressExport | null
}

export async function readImportFile(file: File): Promise<ImportPayload> {
  return parseImportZip(new Uint8Array(await file.arrayBuffer()))
}

export function parseImportZip(bytes: Uint8Array): ImportPayload {
  const files = unzipSync(bytes)
  const repertoireBytes = files['repertoire.json']
  const trainBytes = files['train-progress.json']
  if (!repertoireBytes && !trainBytes) throw new Error('Could not import data.')

  return {
    repertoire: repertoireBytes ? parseRepertoireExport(strFromU8(repertoireBytes)) : null,
    trainProgress: trainBytes ? parseTrainProgressExport(strFromU8(trainBytes)) : null,
  }
}

function parseRepertoireExport(text: string): RepertoireExport {
  const value = parseJson(text)
  if (!isRecord(value) || !Array.isArray(value.repertoires) || !Array.isArray(value.chains)) {
    throw new Error('Could not import data.')
  }
  return {
    repertoires: value.repertoires.map(parseRepertoire),
    chains: value.chains.map(parseChain),
  }
}

function parseTrainProgressExport(text: string): TrainProgressExport {
  const value = parseJson(text)
  if (!isRecord(value) || !isRecord(value.cards) || !isRecord(value.stats)) {
    throw new Error('Could not import data.')
  }
  const cards: Record<string, Record<string, SrsCard>> = {}
  for (const [repertoireId, repertoireCards] of Object.entries(value.cards)) {
    if (!isRecord(repertoireCards)) throw new Error('Could not import data.')
    const nextCards: Record<string, SrsCard> = {}
    for (const [sans, card] of Object.entries(repertoireCards)) {
      nextCards[sans] = parseCard(card)
    }
    cards[repertoireId] = nextCards
  }
  return { cards, stats: parseStats(value.stats) }
}

function parseRepertoire(value: unknown): RepertoireMeta {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !isColor(value.color) ||
    !Array.isArray(value.startSans) ||
    value.startSans.some((san) => typeof san !== 'string') ||
    (value.total !== undefined && typeof value.total !== 'number')
  ) {
    throw new Error('Could not import data.')
  }
  return {
    id: value.id,
    name: value.name,
    color: value.color,
    startSans: value.startSans,
    total: typeof value.total === 'number' ? value.total : 0,
  }
}

function parseChain(value: unknown): Chain {
  if (
    !isRecord(value) ||
    typeof value.repertoireId !== 'string' ||
    typeof value.sans !== 'string' ||
    typeof value.lastFen !== 'string'
  ) {
    throw new Error('Could not import data.')
  }
  return {
    repertoireId: value.repertoireId,
    sans: value.sans,
    lastFen: value.lastFen,
  }
}

function parseCard(value: unknown): SrsCard {
  if (
    !isRecord(value) ||
    typeof value.key !== 'string' ||
    typeof value.rank !== 'number' ||
    typeof value.ease !== 'number' ||
    typeof value.intervalDays !== 'number' ||
    typeof value.dueAt !== 'number' ||
    typeof value.reps !== 'number' ||
    typeof value.lapses !== 'number'
  ) {
    throw new Error('Could not import data.')
  }
  return {
    key: value.key,
    rank: value.rank,
    ease: value.ease,
    intervalDays: value.intervalDays,
    dueAt: value.dueAt,
    reps: value.reps,
    lapses: value.lapses,
  }
}

function parseStats(value: Record<string, unknown>): TrainerStats {
  if (
    typeof value.misses !== 'number' ||
    typeof value.failedRetries !== 'number' ||
    typeof value.solves !== 'number' ||
    typeof value.hints !== 'number'
  ) {
    throw new Error('Could not import data.')
  }
  return {
    misses: value.misses,
    failedRetries: value.failedRetries,
    solves: value.solves,
    hints: value.hints,
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new Error('Could not import data.')
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isColor(value: unknown): value is Color {
  return value === 'white' || value === 'black'
}
