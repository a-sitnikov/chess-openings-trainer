import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { createCard, type SrsCard } from 'src/utils/srs/schedule'

const DAY = 24 * 60 * 60 * 1000

export const QUEENS_GAMBIT: RepertoireMeta = {
  id: 'queens-gambit',
  name: "Queen's Gambit",
  color: 'white',
  startSans: ['d4', 'd5', 'c4'],
  total: 12,
}

export const SICILIAN: RepertoireMeta = {
  id: 'sicilian',
  name: 'Sicilian Defense',
  color: 'black',
  startSans: ['e4', 'c5'],
  total: 8,
}

export const QUEENS_GAMBIT_CARDS: Record<string, SrsCard> = {
  'd4 d5 c4 e6': {
    ...createCard('d4 d5 c4 e6', Date.now()),
    rank: 1,
    reps: 1,
    dueAt: Date.now() - DAY,
  },
  'd4 d5 c4 c6': createCard('d4 d5 c4 c6', Date.now()),
  'd4 d5 c4 Nf6': {
    ...createCard('d4 d5 c4 Nf6', Date.now()),
    rank: 2,
    reps: 2,
    dueAt: Date.now() + DAY,
  },
}

export const SICILIAN_CARDS: Record<string, SrsCard> = {
  'e4 c5 Nf3': createCard('e4 c5 Nf3', Date.now()),
  'e4 c5 Nc3': {
    ...createCard('e4 c5 Nc3', Date.now()),
    rank: 1,
    reps: 1,
    dueAt: Date.now() - DAY,
  },
}
