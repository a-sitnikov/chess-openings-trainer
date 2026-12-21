import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import {
  listAllChains,
  listRepertoires,
  loadCards,
  loadStats,
  type TrainerStats,
} from 'src/utils/storage/local'

export interface RepertoireExport {
  repertoires: RepertoireMeta[]
  chains: Chain[]
}

export interface TrainProgressExport {
  cards: Record<string, Record<string, SrsCard>>
  stats: TrainerStats
}

export async function loadRepertoireExport(): Promise<RepertoireExport> {
  return {
    repertoires: await listRepertoires(),
    chains: await listAllChains(),
  }
}

export async function loadTrainProgressExport(): Promise<TrainProgressExport> {
  const repertoires = await listRepertoires()
  const chains = await listAllChains()
  const liveIds = new Set(repertoires.map((repertoire) => repertoire.id))
  const liveSans = new Map<string, Set<string>>()
  for (const chain of chains) {
    const sans = liveSans.get(chain.repertoireId) ?? new Set<string>()
    sans.add(chain.sans)
    liveSans.set(chain.repertoireId, sans)
  }

  const cards: Record<string, Record<string, SrsCard>> = {}
  for (const [repertoireId, repertoireCards] of Object.entries(await loadCards())) {
    if (!liveIds.has(repertoireId)) continue
    const allowed = liveSans.get(repertoireId) ?? new Set<string>()
    const nextCards: Record<string, SrsCard> = {}
    for (const [sans, card] of Object.entries(repertoireCards)) {
      if (allowed.has(sans)) nextCards[sans] = card
    }
    cards[repertoireId] = nextCards
  }

  return {
    cards,
    stats: await loadStats(),
  }
}
