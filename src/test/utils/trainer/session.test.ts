import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createChain, startFen } from '../../../utils/repertoire/chains'
import { createRepertoire } from '../../../utils/repertoire/chains'
import { createCard } from '../../../utils/srs/schedule'
import { TrainerSession } from '../../../utils/trainer/session'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function qgDeck() {
  return createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: ['d4', 'd5', 'c4'],
  })
}

describe('trainer session', () => {
  it('starts at the initial position of the due chain', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.id]: createCard(chain.id, 0) },
      now: () => 0,
    })

    const state = await session.start()
    expect(state.fen).toBe(startFen(repertoire))
    expect(state.sans).toEqual([])
    expect(state.chainId).toBe(chain.id)
  })

  it('accepts the next chain move from either side', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.id]: createCard(chain.id, 0) },
      now: () => 0,
    })

    await session.start()
    const afterBlack = await session.playMove('e6')
    expect(afterBlack.lastResult).toBe('correct')
    expect(afterBlack.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))

    const afterWhite = await session.playMove('Nc3')
    expect(afterWhite.lineComplete).toBe(true)
    expect(afterWhite.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
  })

  it('marks a wrong move failed and requires a replay', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.id]: createCard(chain.id, 0) },
      now: () => 0,
    })

    await session.start()
    const wrong = await session.playMove('c6')
    expect(wrong.message).toBe('Wrong move')
    expect(wrong.fen).toBe(startFen(repertoire))
    expect(wrong.awaitingReplay).toBe(true)

    await session.hint()
    const solved = await session.playMove('e6')
    expect(solved.failedRetry).toBe(true)
    await session.playMove('Nc3')
    expect(session.getCards()[chain.id]?.lapses).toBe(1)
  })

  it('grades the chain once after the last move', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.id]: createCard(chain.id, 0) },
      now: () => 0,
    })

    await session.start()
    await session.playMove('e6')
    expect(session.getCards()[chain.id]?.reps).toBe(0)
    await session.playMove('Nc3')
    expect(session.getCards()[chain.id]?.reps).toBe(1)
    expect(session.getCards()[chain.id]?.rank).toBe(1)
  })

  it('opens the next due chain after Next', async () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [first, second],
      cards: {
        [first.id]: createCard(first.id, 0),
        [second.id]: createCard(second.id, 0),
      },
      now: () => 0,
    })

    await session.start()
    const started = session.getState().chainId
    await session.playMove(started === first.id ? 'e6' : 'c6')
    await session.playMove('Nc3')
    const next = await session.nextChain()
    expect(next.chainId).not.toBe(started)
    expect(next.fen).toBe(startFen(repertoire))
    expect(next.lineComplete).toBe(false)
  })
})
