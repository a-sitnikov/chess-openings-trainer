import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createChain, createRepertoire, startFen } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'
import { createTrainerStore } from 'src/utils/trainer/createTrainerStore'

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

describe('createTrainerStore', () => {
  it('starts on the repertoire position before the opponent reply', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().start()
    const state = store.getState()
    expect(state.fen).toBe(startFen(repertoire))
    expect(state.sans).toEqual([])
    expect(state.chainSans).toEqual(['e6', 'Nc3'])
    expect(state.lastResult).toBeNull()

    store.getState().playOpponentMoves()
    const afterOpponent = store.getState()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(afterOpponent.sans).toEqual(['e6'])
    expect(afterOpponent.message).toBe('Your move')
  })

  it('keeps a correct user move on the board until the opponent reply', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6', 'Nf3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().start()
    store.getState().playOpponentMoves()
    store.getState().playMove('Nc3')
    const afterWhite = store.getState()
    expect(afterWhite.lastResult).toBe('correct')
    expect(afterWhite.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']))
    expect(afterWhite.sans).toEqual(['e6', 'Nc3'])
    expect(afterWhite.message).toBe('Best move! Keep going…')
    expect(afterWhite.lineComplete).toBe(false)
    expect(afterWhite.lastMove).toEqual(['b1', 'c3'])

    store.getState().playOpponentMoves()
    const afterOpponent = store.getState()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))
    expect(afterOpponent.sans).toEqual(['e6', 'Nc3', 'Nf6'])
    expect(afterOpponent.message).toBe('Your move')
    expect(afterOpponent.lastMove).toEqual(['g8', 'f6'])

    store.getState().playMove('Nf3')
    const afterLast = store.getState()
    expect(afterLast.lineComplete).toBe(true)
    expect(afterLast.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3']))
    expect(afterLast.failedRetry).toBe(false)
  })

  it('lets Black play first and then auto-plays White', () => {
    const repertoire = createRepertoire({
      name: 'Slav',
      color: 'black',
      startSans: ['d4'],
    })
    const chain = createChain(repertoire.id, repertoire.startSans, ['d5', 'c4', 'c6'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().start()
    const started = store.getState()
    expect(started.fen).toBe(startFen(repertoire))
    expect(started.sans).toEqual([])
    expect(started.message).toBe('Your move')

    store.getState().playMove('d5')
    const afterBlack = store.getState()
    expect(afterBlack.fen).toBe(fenAfter(['d4', 'd5']))
    expect(afterBlack.sans).toEqual(['d5'])
    expect(afterBlack.message).toBe('Best move! Keep going…')

    store.getState().playOpponentMoves()
    const afterWhite = store.getState()
    expect(afterWhite.fen).toBe(fenAfter(['d4', 'd5', 'c4']))
    expect(afterWhite.sans).toEqual(['d5', 'c4'])
    expect(afterWhite.message).toBe('Your move')

    store.getState().playMove('c6')
    const afterLast = store.getState()
    expect(afterLast.lineComplete).toBe(true)
    expect(afterLast.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'c6']))
  })

  it('plays a wrong move on the board, then reverts it', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().start()
    store.getState().playOpponentMoves()
    store.getState().playMove('Nf3')
    const wrong = store.getState()
    expect(wrong.message).toBe("That's not the move!")
    expect(wrong.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nf3']))
    expect(wrong.sans).toEqual(['e6'])
    expect(wrong.failSquare).toBe('f3')
    expect(wrong.awaitingReplay).toBe(true)
    expect(wrong.lastMove).toEqual(['g1', 'f3'])

    store.getState().revertWrongMove()
    const reverted = store.getState()
    expect(reverted.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(reverted.sans).toEqual(['e6'])
    expect(reverted.message).toBe("That's not the move!")
    expect(reverted.failSquare).toBeNull()
    expect(reverted.awaitingReplay).toBe(true)

    store.getState().hint()
    store.getState().playMove('Nc3')
    const solved = store.getState()
    expect(solved.failedRetry).toBe(true)
    expect(solved.lineComplete).toBe(true)
    expect(store.getState().getCards()[chain.sans]?.lapses).toBe(1)
  })

  it('grades the chain once after the last user move', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().start()
    store.getState().playOpponentMoves()
    expect(store.getState().getCards()[chain.sans]?.reps).toBe(0)
    store.getState().playMove('Nc3')
    expect(store.getState().getCards()[chain.sans]?.reps).toBe(1)
    expect(store.getState().getCards()[chain.sans]?.rank).toBe(1)
  })

  it('starts the requested chain even when another chain is due first', () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [first, second],
      cards: {
        [first.sans]: createCard(first.sans, 0),
        [second.sans]: createCard(second.sans, 0),
      },
      now: () => 0,
      startSans: ['c6', 'Nc3'],
    })

    store.getState().start()
    const state = store.getState()
    expect(state.chainSans).toEqual(['c6', 'Nc3'])
    expect(state.fen).toBe(startFen(repertoire))
    store.getState().playOpponentMoves()
    const afterOpponent = store.getState()
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'c6']))
    expect(afterOpponent.sans).toEqual(['c6'])
  })

  it('opens the next due chain after Next', () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [first, second],
      cards: {
        [first.sans]: createCard(first.sans, 0),
        [second.sans]: createCard(second.sans, 0),
      },
      now: () => 0,
    })

    store.getState().start()
    store.getState().playOpponentMoves()
    const started = store.getState().chainSans
    store.getState().playMove('Nc3')
    store.getState().nextChain()
    const next = store.getState()
    expect(next.chainSans).not.toEqual(started)
    expect(next.sans).toEqual([])
    expect(next.fen).toBe(startFen(repertoire))
    store.getState().playOpponentMoves()
    const afterOpponent = store.getState()
    expect(afterOpponent.sans).toEqual([afterOpponent.chainSans[0]])
    expect(afterOpponent.fen).toBe(fenAfter(['d4', 'd5', 'c4', afterOpponent.chainSans[0]!]))
    expect(afterOpponent.lineComplete).toBe(false)
  })

  it('keeps the chain and the played moves when start is called again', () => {
    const repertoire = qgDeck()
    const first = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6', 'Nf3'])
    const second = createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3', 'Nf6', 'Nf3'])
    const store = createTrainerStore({
      repertoire,
      chains: [first, second],
      cards: {
        [first.sans]: createCard(first.sans, 0),
        [second.sans]: createCard(second.sans, 0),
      },
      now: () => 0,
    })

    expect(store.getState().chainSans).toHaveLength(4)
    store.getState().playOpponentMoves()
    store.getState().playMove('Nc3')
    const played = store.getState()
    expect(played.sans).toHaveLength(2)

    store.getState().start()
    const restarted = store.getState()
    expect(restarted.fen).toBe(played.fen)
    expect(restarted.sans).toEqual(played.sans)
    expect(restarted.chainSans).toEqual(played.chainSans)
  })

  it('shows the solution and grades the finished chain Again', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().playOpponentMoves()
    store.getState().solve()
    expect(store.getState().solveMoves).toEqual([{ from: 'b1', to: 'c3' }])
    expect(store.getState().message).toBe('Solve')

    store.getState().playMove('Nc3')
    expect(store.getState().lineComplete).toBe(true)
    expect(store.getState().getCards()[chain.sans]?.lapses).toBe(1)
  })

  it('reports no due cards for an empty deck', () => {
    const store = createTrainerStore({
      repertoire: qgDeck(),
      chains: [],
      cards: {},
      now: () => 0,
    })

    expect(store.getState().lineComplete).toBe(true)
    expect(store.getState().message).toBe('No due cards')
  })

  it('ignores moves while a wrong move is held, and hint reverts it', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
    })

    store.getState().playOpponentMoves()
    store.getState().playMove('Nf3')
    const wrong = store.getState()
    store.getState().playMove('Nc3')
    expect(store.getState()).toEqual(wrong)

    store.getState().hint()
    const hinted = store.getState()
    expect(hinted.fen).toBe(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(hinted.failSquare).toBeNull()
    expect(hinted.hintSquares).toEqual(['b1'])
  })

  it('falls back to a due chain when startSans matches no chain', () => {
    const repertoire = qgDeck()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3'])
    const store = createTrainerStore({
      repertoire,
      chains: [chain],
      cards: { [chain.sans]: createCard(chain.sans, 0) },
      now: () => 0,
      startSans: ['c6', 'Nf3'],
    })

    expect(store.getState().chainSans).toEqual(['e6', 'Nc3'])
  })
})
