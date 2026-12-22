import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createChain, startFen } from 'src/utils/repertoire/chains'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'
import { TrainerSession } from 'src/utils/trainer/session'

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
  it('starts on the repertoire position before the opponent reply', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    const state = await session.start()
    expect(state.fen).toBe(startFen(repertoire))
    expect(state.sans).toEqual([])
    expect(state.chainSans).toEqual(['e6', 'Nc3'])
    expect(state.lastResult).toBeNull()

    const afterOpponent = await session.playOpponentMoves()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(afterOpponent.sans).toEqual(['e6'])
    expect(afterOpponent.message).toBe('Your move')
  })

  it('keeps a correct user move on the board until the opponent reply', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6', 'Nf3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    await session.start()
    await session.playOpponentMoves()
    const afterWhite = await session.playMove('Nc3')
    expect(afterWhite.lastResult).toBe('correct')
    expect(afterWhite.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    expect(afterWhite.sans).toEqual(['e6', 'Nc3'])
    expect(afterWhite.message).toBe('Best move! Keep going…')
    expect(afterWhite.lineComplete).toBe(false)
    expect(afterWhite.lastMove).toEqual(['b1', 'c3'])

    const afterOpponent = await session.playOpponentMoves()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    expect(afterOpponent.sans).toEqual(['e6', 'Nc3', 'Nf6'])
    expect(afterOpponent.message).toBe('Your move')
    expect(afterOpponent.lastMove).toEqual(['g8', 'f6'])

    const afterLast = await session.playMove('Nf3')
    expect(afterLast.lineComplete).toBe(true)
    expect(afterLast.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3']))
    expect(afterLast.failedRetry).toBe(false)
  })

  it('lets Black play first and then auto-plays White', async () => {
    const repertoire = createRepertoire({
      name: 'Slav',
      color: 'black',
      startSans: ['d4'],
    })
    const chain = createChain(repertoire.id, repertoire.startSans, ['d5', 'c4', 'c6'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    const started = await session.start()
    expect(started.fen).toBe(startFen(repertoire))
    expect(started.sans).toEqual([])
    expect(started.message).toBe('Your move')

    const afterBlack = await session.playMove('d5')
    expect(afterBlack.fen).toBe(fenAfter(['d4', 'd5']))
    expect(afterBlack.sans).toEqual(['d5'])
    expect(afterBlack.message).toBe('Best move! Keep going…')

    const afterWhite = await session.playOpponentMoves()
    expect(afterWhite.fen).toBe(fenAfter(['d4', 'd5', 'c4']))
    expect(afterWhite.sans).toEqual(['d5', 'c4'])
    expect(afterWhite.message).toBe('Your move')

    const afterLast = await session.playMove('c6')
    expect(afterLast.lineComplete).toBe(true)
    expect(afterLast.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'c6']))
  })

  it('plays a wrong move on the board, then reverts it', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    await session.start()
    await session.playOpponentMoves()
    const wrong = await session.playMove('Nf3')
    expect(wrong.message).toBe("That's not the move!")
    expect(wrong.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nf3']))
    expect(wrong.sans).toEqual(['e6'])
    expect(wrong.failSquare).toBe('f3')
    expect(wrong.awaitingReplay).toBe(true)
    expect(wrong.lastMove).toEqual(['g1', 'f3'])

    const reverted = await session.revertWrongMove()
    expect(reverted.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(reverted.sans).toEqual(['e6'])
    expect(reverted.message).toBe("That's not the move!")
    expect(reverted.failSquare).toBeNull()
    expect(reverted.awaitingReplay).toBe(true)

    await session.hint()
    const solved = await session.playMove('Nc3')
    expect(solved.failedRetry).toBe(true)
    expect(solved.lineComplete).toBe(true)
    expect(session.getCards()[chain.sans]?.lapses).toBe(1)
  })

  it('grades the chain once after the last user move', async () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    await session.start()
    await session.playOpponentMoves()
    expect(session.getCards()[chain.sans]?.reps).toBe(0)
    await session.playMove('Nc3')
    expect(session.getCards()[chain.sans]?.reps).toBe(1)
    expect(session.getCards()[chain.sans]?.rank).toBe(1)
  })

  it('starts the requested chain even when another chain is due first', async () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [first, second],
      cards: {
        [first.sans]: createCard(first.sans, 0),
        [second.sans]: createCard(second.sans, 0),
      },
      now: () => 0,
      startSans: ['c6', 'Nc3'],
    })

    const state = await session.start()
    expect(state.chainSans).toEqual(['c6', 'Nc3'])
    expect(state.fen).toBe(startFen(repertoire))
    const afterOpponent = await session.playOpponentMoves()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'c6']))
    expect(afterOpponent.sans).toEqual(['c6'])
  })

  it('opens the next due chain after Next', async () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const session = new TrainerSession({
      repertoire,
      chains: [first, second],
      cards: {
        [first.sans]: createCard(first.sans, 0),
        [second.sans]: createCard(second.sans, 0),
      },
      now: () => 0,
    })

    await session.start()
    await session.playOpponentMoves()
    const started = session.getState().chainSans
    await session.playMove('Nc3')
    const next = await session.nextChain()
    expect(next.chainSans).not.toEqual(started)
    expect(next.sans).toEqual([])
    expect(next.fen).toBe(startFen(repertoire))
    const afterOpponent = await session.playOpponentMoves()
    expect(afterOpponent.sans).toEqual([afterOpponent.chainSans[0]])
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', afterOpponent.chainSans[0]!]))
    expect(afterOpponent.lineComplete).toBe(false)
  })
})
