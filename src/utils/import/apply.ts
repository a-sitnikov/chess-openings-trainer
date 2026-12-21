import type { ImportPayload } from './parse'
import {
  listRepertoires,
  loadCards,
  putChain,
  putRepertoire,
  saveCards,
  saveStats,
} from 'src/utils/storage/local'

export interface ImportSelection {
  repertoire: boolean
  trainProgress: boolean
}

export async function applyImport(
  payload: ImportPayload,
  selection: ImportSelection,
): Promise<void> {
  if (selection.repertoire && payload.repertoire) {
    const importedIds = new Set(payload.repertoire.repertoires.map((repertoire) => repertoire.id))
    for (const repertoire of payload.repertoire.repertoires) {
      await putRepertoire(repertoire)
    }
    for (const chain of payload.repertoire.chains) {
      if (importedIds.has(chain.repertoireId)) await putChain(chain)
    }
  }

  if (selection.trainProgress && payload.trainProgress) {
    const liveIds = new Set((await listRepertoires()).map((repertoire) => repertoire.id))
    const nextCards = { ...(await loadCards()) }
    for (const [repertoireId, repertoireCards] of Object.entries(payload.trainProgress.cards)) {
      if (!liveIds.has(repertoireId)) continue
      nextCards[repertoireId] = {
        ...(nextCards[repertoireId] ?? {}),
        ...repertoireCards,
      }
    }
    await saveCards(nextCards)
    await saveStats(payload.trainProgress.stats)
  }
}
