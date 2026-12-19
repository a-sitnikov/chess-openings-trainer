export interface SrsCard {
  key: string
  rank: number
  ease: number
  intervalDays: number
  dueAt: number
  reps: number
  lapses: number
}

const DAY = 24 * 60 * 60 * 1000

export function createCard(key: string, now: number): SrsCard {
  return {
    key,
    rank: 0,
    ease: 2.5,
    intervalDays: 0,
    dueAt: now,
    reps: 0,
    lapses: 0,
  }
}

export function gradeGood(card: SrsCard, now: number): SrsCard {
  const intervalDays = card.reps === 0 ? 1 : card.reps === 1 ? 3 : card.intervalDays * card.ease
  return {
    ...card,
    rank: card.rank + 1,
    intervalDays,
    dueAt: now + intervalDays * DAY,
    reps: card.reps + 1,
  }
}

export function gradeAgain(card: SrsCard, now: number): SrsCard {
  return {
    ...card,
    rank: Math.max(0, card.rank - 1),
    ease: Math.max(1.3, Number((card.ease - 0.2).toFixed(2))),
    intervalDays: 0,
    dueAt: now + 60_000,
    lapses: card.lapses + 1,
  }
}

export function dueQueue(cards: SrsCard[], now: number, newLimit: number): SrsCard[] {
  const due = cards
    .filter((card) => (card.reps > 0 || card.rank > 0) && card.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt || a.rank - b.rank)
  const fresh = cards
    .filter((card) => card.reps === 0 && card.rank === 0 && card.dueAt <= now)
    .slice(0, newLimit)
  return [...due, ...fresh]
}

export function ensureCards(
  cards: Record<string, SrsCard>,
  keys: string[],
  now: number,
): Record<string, SrsCard> {
  const next = { ...cards }
  for (const key of keys) {
    if (!next[key]) next[key] = createCard(key, now)
  }
  return next
}
