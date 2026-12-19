import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { acceptedMoves, createRepertoire, opponentMoves } from '../../../utils/repertoire/tree'
import { CreateSession } from '../../../utils/create/session'
import { positionKey } from '../../../utils/chess/position'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function makeSession(repertoire = createRepertoire({
  name: "Queen's Gambit",
  color: 'white',
  startSans: ['d4', 'd5', 'c4'],
})) {
  const session = new CreateSession({
    repertoire,
    cards: {},
    source: 'engine',
    engine: {
      bestMove: async () => 'e7e6',
      rankMoves: async () => [
        { san: 'Nc3', uci: 'b1c3', rank: 1, evalText: '+0.30' },
        { san: 'Nf3', uci: 'g1f3', rank: 2, evalText: '+0.20' },
      ],
    },
    explorer: { mostPlayed: async () => [] },
  })
  return { repertoire, session }
}

describe('create session', () => {
  it('keeps played moves off the repertoire until save', async () => {
    const { repertoire, session } = makeSession()
    await session.start()
    session.playUser('Nc3')

    const afterC4 = positionKey(fenAfter(['d4', 'd5', 'c4']))
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(opponentMoves(repertoire, afterC4)).toEqual([])
    expect(acceptedMoves(repertoire, afterE6)).toEqual([])
  })

  it('saves every position in the current game and marks user moves correct', async () => {
    const { repertoire, session } = makeSession()
    await session.start()
    session.playUser('Nc3')
    await session.playOpponent('Nf6')
    session.playUser('Nf3')
    session.save()

    const afterC4 = positionKey(fenAfter(['d4', 'd5', 'c4']))
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterNc3Nf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))

    expect(opponentMoves(repertoire, afterC4)).toEqual(['e6'])
    expect(acceptedMoves(repertoire, afterE6)).toEqual(['Nc3'])
    expect(opponentMoves(repertoire, positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3'])))).toEqual(['Nf6'])
    expect(acceptedMoves(repertoire, afterNc3Nf6)).toEqual(['Nf3'])
    expect(session.getCards()[afterE6]?.rank).toBe(0)
    expect(session.getCards()[afterNc3Nf6]?.rank).toBe(0)
  })

  it('keeps earlier saved user moves when a later game saves a different move', async () => {
    const { repertoire, session } = makeSession()
    await session.start()
    session.playUser('Nc3')
    session.save()

    await session.back()
    session.playUser('Nf3')
    session.save()

    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    expect(acceptedMoves(repertoire, afterE6).sort()).toEqual(['Nc3', 'Nf3'])
  })
})
