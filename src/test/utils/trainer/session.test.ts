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
    })

    await session.start()
    const afterWrongSetup = session.getState()
    expect(afterWrongSetup.fenKey).toBe(target)

    const result = await session.playUserMove('Nf3')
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
    })

    await session.start()
    const wrong = await session.playUserMove('e4')
    expect(wrong.message).toBe('Wrong move')
    expect(wrong.fenKey).toBe(target)
    expect(wrong.awaitingReplay).toBe(true)

    await session.hint()
    const solved = await session.playUserMove('Nc3')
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
      drillAllBranches: true,
    })

    await session.start()
    await session.playUserMove('Nc3')
    await session.continueLine()
    await session.playUserMove('Nf3')

    expect(session.getCards()[first]?.reps).toBe(1)
    expect(session.getCards()[second]?.reps).toBe(1)
  })

  it('uses unused saved opponent replies that share the prefix', async () => {
    const repertoire = qgRepertoire()
    const session = new TrainerSession({
      repertoire,
      cards: {},
      now: () => 0,
      drillAllBranches: true,
    })

    const first = await session.start()
    expect(['e6', 'c6']).toContain(first.lastOpponentSan)

    await session.playUserMove('Nc3')
    const second = await session.nextBranch()
    expect(['e6', 'c6']).toContain(second.lastOpponentSan)
    expect(second.lastOpponentSan).not.toBe(first.lastOpponentSan)
  })

  it('plays the opponent reply that leads to the fewest reps', async () => {
    const repertoire = qgRepertoire()
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterC6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'c6']))
    const session = new TrainerSession({
      repertoire,
      cards: {
        [afterE6]: { ...createCard(afterE6, 0), reps: 4 },
        [afterC6]: { ...createCard(afterC6, 0), reps: 1 },
      },
      now: () => 0,
      drillAllBranches: true,
      random: () => 0,
    })

    const started = await session.start()
    expect(started.lastOpponentSan).toBe('c6')
    expect(started.opponentChoices.map((choice) => choice.san)).toEqual(['c6', 'e6'])
  })

  it('lists up to 5 opponent replies sorted by reps after a user move', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']), 'Nc6')
    addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']), 'e5')
    addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']), 'c5')
    addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']), 'a6')
    addMove(repertoire, fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']), 'h6')
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    const afterNc6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nc6']))
    const afterE5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'e5']))
    const afterC5 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'c5']))
    const afterA6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'a6']))
    const afterH6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'h6']))
    const session = new TrainerSession({
      repertoire,
      cards: {
        [afterE6]: createCard(afterE6, 0),
        [afterNf6]: { ...createCard(afterNf6, 0), reps: 3 },
        [afterNc6]: { ...createCard(afterNc6, 0), reps: 1 },
        [afterE5]: { ...createCard(afterE5, 0), reps: 0 },
        [afterC5]: { ...createCard(afterC5, 0), reps: 2 },
        [afterA6]: { ...createCard(afterA6, 0), reps: 4 },
        [afterH6]: { ...createCard(afterH6, 0), reps: 5 },
      },
      now: () => 0,
      drillAllBranches: true,
      random: () => 0,
    })

    await session.start()
    const afterUser = await session.playUserMove('Nc3')
    expect(afterUser.opponentChoices.map((choice) => choice.san)).toEqual([
      'e5',
      'Nc6',
      'c5',
      'Nf6',
      'a6',
    ])
    expect(afterUser.opponentChoices).toHaveLength(5)
    expect(afterUser.opponentChoices[0]).toMatchObject({
      san: 'e5',
      reps: 0,
      rank: 0,
      ease: 2.5,
      lapses: 0,
      due: true,
    })
  })

  it('picks a random opponent reply when reps are equal', async () => {
    const repertoire = qgRepertoire()
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterC6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'c6']))
    const cards = {
      [afterE6]: createCard(afterE6, 0),
      [afterC6]: createCard(afterC6, 0),
    }

    const first = new TrainerSession({
      repertoire,
      cards,
      now: () => 0,
      drillAllBranches: true,
      random: () => 0,
    })
    expect((await first.start()).lastOpponentSan).toBe('c6')

    const second = new TrainerSession({
      repertoire,
      cards,
      now: () => 0,
      drillAllBranches: true,
      random: () => 0.99,
    })
    expect((await second.start()).lastOpponentSan).toBe('e6')
  })

  it('ends the line on the last user move without inventing an opponent reply', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
    })

    await session.start()
    const afterUser = await session.playUserMove('Nc3')
    expect(afterUser.lineComplete).toBe(true)
    expect(afterUser.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    expect(afterUser.lastMove).toEqual(['b1', 'c3'])

    const result = await session.continueLine()

    expect(result.lineComplete).toBe(true)
    expect(result.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    expect(result.lastMove).toEqual(['b1', 'c3'])
    expect(result.sans).toEqual(['e6', 'Nc3'])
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
    })

    await session.start()
    const afterUser = await session.playUserMove('Nc3')
    expect(afterUser.lineComplete).toBe(false)

    const afterOpponent = await session.continueLine()
    expect(afterOpponent.lineComplete).toBe(false)
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
  })

  it('plays a saved opponent reply and then ends on the next user move', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    const target = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const session = new TrainerSession({
      repertoire,
      cards: { [target]: createCard(target, 0) },
      now: () => 0,
    })

    await session.start()
    await session.playUserMove('Nc3')
    const afterOpponent = await session.continueLine()
    expect(afterOpponent.lineComplete).toBe(false)
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    expect(afterOpponent.message).toBe('Your move')

    const result = await session.playUserMove('Nf3')
    expect(result.lineComplete).toBe(true)
    expect(result.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3']))
    expect(result.lastMove).toEqual(['g1', 'f3'])
    expect((await session.continueLine()).sans).toEqual(['e6', 'Nc3', 'Nf6', 'Nf3'])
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
    })

    const started = await session.start()
    expect(started.sans).toEqual(['e6'])

    await session.playUserMove('Nc3')
    const continued = await session.continueLine()
    expect(continued.sans).toEqual(['e6', 'Nc3', 'Nf6'])
  })

  it('ends on the new last user move after a continuation is added', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])
    const session = new TrainerSession({
      repertoire,
      cards: {},
      now: () => 0,
      drillAllBranches: true,
    })

    await session.start()
    await session.playUserMove('Nc3')
    const afterOpponent = await session.continueLine()
    expect(afterOpponent.lineComplete).toBe(false)
    expect(afterOpponent.lastOpponentSan).toBe('Nf6')

    await session.playUserMove('Nf3')
    const result = await session.continueLine()
    expect(result.lineComplete).toBe(true)
    expect(result.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3']))
    expect(result.sans).toEqual(['e6', 'Nc3', 'Nf6', 'Nf3'])
  })
})
