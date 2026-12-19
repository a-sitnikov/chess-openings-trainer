import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { addMove, createRepertoire, saveLine } from '../../../utils/repertoire/tree'
import { createCard } from '../../../utils/srs/schedule'
import { TrainerSession } from '../../../utils/trainer/session'
import { positionKey } from '../../../utils/chess/position'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function qgRepertoire() {
  const repertoire = createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: ['d4', 'd5', 'c4'],
  })
  saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
  addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6']), 'Nf3')
  saveLine(repertoire, ['d4', 'd5', 'c4', 'c6', 'Nc3'])
  return repertoire
}

describe('trainer session', () => {
  it('accepts any saved move at a position', async () => {
    const repertoire = qgRepertoire()
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    await session.start()
    const afterWrongSetup = session.getState()
    expect(afterWrongSetup.fenKey).toBe(target)

    const result = session.playUserMove('Nf3')
    expect(result.lastResult).toBe('correct')
    expect(result.message).not.toBe('Wrong move')
  })

  it('marks a non-repertoire move wrong and requires a replay', async () => {
    const repertoire = qgRepertoire()
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    await session.start()
    const wrong = session.playUserMove('e4')
    expect(wrong.message).toBe('Wrong move')
    expect(wrong.fenKey).toBe(target)
    expect(wrong.awaitingReplay).toBe(true)

    session.hint()
    const solved = session.playUserMove('Nc3')
    expect(solved.failedRetry).toBe(true)
    expect(session.getCards()[target]?.rank).toBe(0)
    expect(session.getCards()[target]?.lapses).toBe(1)
  })

  it('grades every user move when drilling from the start', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    const first = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const second = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    const session = new TrainerSession({
      repertoire,
      cards: {
        [first]: createCard(first, 0),
        [second]: createCard(second, 0),
      },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
      drillAllBranches: true,
    })

    await session.start()
    session.playUserMove('Nc3')
    await session.continueLine()
    session.playUserMove('Nf3')

    expect(session.getCards()[first]?.reps).toBe(1)
    expect(session.getCards()[second]?.reps).toBe(1)
  })

  it('uses unused saved opponent replies that share the prefix', async () => {
    const repertoire = qgRepertoire()
    const session = new TrainerSession({
      repertoire,
      cards: {},
      now: () => 0,
      engine: { bestMove: async () => 'b8c6', rankMoves: async () => [] },
      drillAllBranches: true,
    })

    const first = await session.start()
    expect(['e6', 'c6']).toContain(first.lastOpponentSan)

    session.playUserMove('Nc3')
    const second = await session.nextBranch()
    expect(['e6', 'c6']).toContain(second.lastOpponentSan)
    expect(second.lastOpponentSan).not.toBe(first.lastOpponentSan)
  })

  it('keeps the final position and last move when a line is complete', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    await session.start()
    session.playUserMove('Nc3')
    const result = await session.continueLine()

    expect(result.lineComplete).toBe(true)
    expect(result.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    expect(result.lastMove).toEqual(['g8', 'f6'])
  })

  it('does not stop a line at a former move-count cutoff', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    Object.assign(repertoire, { n: 2 })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    await session.start()
    const afterUser = session.playUserMove('Nc3')
    expect(afterUser.lineComplete).toBe(false)

    const afterOpponent = await session.continueLine()
    expect(afterOpponent.lineComplete).toBe(false)
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
  })

  it('completes the line after the opponent reply when no user moves remain', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    await session.start()
    session.playUserMove('Nc3')
    const result = await session.continueLine()

    expect(result.lineComplete).toBe(true)
    expect(result.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    expect(result.lastMove).toEqual(['g8', 'f6'])
  })

  it('exposes the moves played after the start position', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
      engine: { bestMove: async () => 'g8f6', rankMoves: async () => [] },
    })

    const started = await session.start()
    expect(started.sans).toEqual(['e6'])

    session.playUserMove('Nc3')
    const continued = await session.continueLine()
    expect(continued.sans).toEqual(['e6', 'Nc3', 'Nf6'])
  })
})
