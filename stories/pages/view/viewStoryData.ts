import { createChain, chainSans } from 'src/utils/repertoire/chains'
import { createCard, type SrsCard } from 'src/utils/srs/schedule'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'

const DAY = 24 * 60 * 60 * 1000
const LINES = [
  ['e6', 'Nc3', 'Nf6'],
  ['e6', 'Nf3'],
  ['c6', 'Nf3'],
  ['Nf6'],
]

export const VIEW_CHAINS = LINES.map((sans) =>
  createChain(QUEENS_GAMBIT.id, QUEENS_GAMBIT.startSans, sans),
)

export const VIEW_CARDS: Record<string, SrsCard> = {
  [chainSans(LINES[0])]: {
    ...createCard(chainSans(LINES[0]), Date.now()),
    rank: 2,
    reps: 3,
    lapses: 1,
    dueAt: Date.now() - DAY,
  },
  [chainSans(LINES[1])]: createCard(chainSans(LINES[1]), Date.now()),
  [chainSans(LINES[2])]: {
    ...createCard(chainSans(LINES[2]), Date.now()),
    rank: 1,
    reps: 1,
    dueAt: Date.now() + DAY,
  },
  [chainSans(LINES[3])]: {
    ...createCard(chainSans(LINES[3]), Date.now()),
    rank: 3,
    reps: 4,
    dueAt: Date.now() - DAY,
  },
}
