import { describe, expect, it } from 'vitest'
import {
  createCard,
  dueQueue,
  gradeAgain,
  gradeGood,
} from '../../../utils/srs/schedule'

const now = Date.parse('2026-12-19T08:00:00.000Z')

describe('anki schedule', () => {
  it('creates a new card at rank 0 due immediately', () => {
    const card = createCard('fen-a', now)
    expect(card.rank).toBe(0)
    expect(card.ease).toBe(2.5)
    expect(card.intervalDays).toBe(0)
    expect(card.dueAt).toBe(now)
  })

  it('raises rank and interval on Good', () => {
    const first = gradeGood(createCard('fen-a', now), now)
    expect(first.rank).toBe(1)
    expect(first.intervalDays).toBe(1)
    expect(first.dueAt).toBe(now + 24 * 60 * 60 * 1000)

    const second = gradeGood(first, first.dueAt)
    expect(second.rank).toBe(2)
    expect(second.intervalDays).toBe(3)
  })

  it('lowers rank and requeues soon on Again', () => {
    const reviewed = gradeGood(createCard('fen-a', now), now)
    const failed = gradeAgain(reviewed, now)
    expect(failed.rank).toBe(0)
    expect(failed.lapses).toBe(1)
    expect(failed.ease).toBe(2.3)
    expect(failed.dueAt).toBeLessThanOrEqual(now + 60_000)
  })

  it('orders due cards by due date then rank, then new cards', () => {
    const later = { ...createCard('later', now), rank: 2, dueAt: now - 1000 }
    const sooner = { ...createCard('sooner', now), rank: 1, dueAt: now - 5000 }
    const lowRank = { ...createCard('low', now), rank: 0, dueAt: now - 1000 }
    const fresh = createCard('fresh', now)
    const future = { ...createCard('future', now), rank: 3, dueAt: now + 86_400_000 }

    const queue = dueQueue([later, sooner, lowRank, fresh, future], now, 20)
    expect(queue.map((card) => card.key)).toEqual(['sooner', 'later', 'low', 'fresh'])
  })
})
