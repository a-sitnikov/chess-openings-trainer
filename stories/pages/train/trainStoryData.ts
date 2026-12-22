import { createChain, chainSans } from 'src/utils/repertoire/chains'
import { createCard, type SrsCard } from 'src/utils/srs/schedule'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'

const LINES = [
  ['e6', 'Nc3', 'Nf6'],
  ['e6', 'Nf3'],
  ['c6', 'Nf3'],
]

export const TRAIN_CHAINS = LINES.map((sans) =>
  createChain(QUEENS_GAMBIT.id, QUEENS_GAMBIT.startSans, sans),
)

export const TRAIN_CARDS: Record<string, SrsCard> = Object.fromEntries(
  LINES.map((sans) => {
    const key = chainSans(sans)
    return [key, createCard(key, Date.now())]
  }),
)

export const TRAIN_STATS = {
  misses: 0,
  failedRetries: 0,
  solves: 0,
  hints: 0,
}
