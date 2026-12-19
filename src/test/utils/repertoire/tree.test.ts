import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
  acceptedMoves,
  addMove,
  createRepertoire,
  findPath,
  listUserPositions,
  opponentMoves,
  isLineSaved,
  pruneUnreachable,
  sansEndingWithUserMove,
  saveFromStart,
  saveLine,
  startKey,
} from '../../../utils/repertoire/tree'
import { positionKey } from '../../../utils/chess/position'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

describe('repertoire tree', () => {
  it('saves and loads a line into FEN-keyed nodes', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'])

    const afterC4 = positionKey(fenAfter(['d4', 'd5', 'c4']))
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    expect(startKey(repertoire)).toBe(afterC4)
    expect(opponentMoves(repertoire, afterC4)).toEqual(['e6'])
    expect(acceptedMoves(repertoire, afterE6)).toEqual(['Nc3'])
    expect(repertoire).not.toHaveProperty('n')
  })

  it('keeps several accepted moves at one position', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const afterE6 = fenAfter(['d4', 'd5', 'c4', 'e6'])

    addMove(repertoire, afterE6, 'Nc3')
    addMove(repertoire, afterE6, 'Nf3')

    expect(acceptedMoves(repertoire, positionKey(afterE6)).sort()).toEqual(['Nc3', 'Nf3'])
  })

  it('finds a path from the start position to a later FEN', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])

    const path = findPath(repertoire, positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3'])))
    expect(path).toEqual(['e6', 'Nc3'])
  })

  it('lists only user positions reachable from the repertoire start', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveLine(repertoire, ['d4', 'd5', 'c4', 'e6', 'Nc3'])

    const startpos = positionKey(new Chess().fen())
    const afterD4D5 = positionKey(fenAfter(['d4', 'd5']))
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))

    expect(listUserPositions(repertoire)).toEqual([afterE6])
    expect(listUserPositions(repertoire)).not.toContain(startpos)
    expect(listUserPositions(repertoire)).not.toContain(afterD4D5)
  })

  it('saves editor continuations from the repertoire start', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    saveFromStart(repertoire, ['e6', 'Nc3', 'Nf6', 'Nf3'])

    const startpos = positionKey(new Chess().fen())
    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterNf6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6']))

    expect(repertoire.nodes[startpos]).toBeUndefined()
    expect(acceptedMoves(repertoire, afterE6)).toEqual(['Nc3'])
    expect(acceptedMoves(repertoire, afterNf6)).toEqual(['Nf3'])
    expect(listUserPositions(repertoire).sort()).toEqual([afterE6, afterNf6].sort())
  })

  it('adds a new editor line without removing earlier positions', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    saveFromStart(repertoire, ['e6', 'Nc3'])
    saveFromStart(repertoire, ['c6', 'Nc3'])
    pruneUnreachable(repertoire)

    const afterE6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'e6']))
    const afterC6 = positionKey(fenAfter(['d4', 'd5', 'c4', 'c6']))

    expect(acceptedMoves(repertoire, afterE6)).toEqual(['Nc3'])
    expect(acceptedMoves(repertoire, afterC6)).toEqual(['Nc3'])
    expect(listUserPositions(repertoire).sort()).toEqual([afterE6, afterC6].sort())
  })

  it('reports whether the current editor line is already saved', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    saveFromStart(repertoire, ['e6', 'Nc3'])

    expect(isLineSaved(repertoire, [])).toBe(true)
    expect(isLineSaved(repertoire, ['e6', 'Nc3'])).toBe(true)
    expect(isLineSaved(repertoire, ['e6', 'Nf3'])).toBe(false)
  })

  it('keeps only the prefix that ends with the user move', () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })

    expect(sansEndingWithUserMove(repertoire, ['Bf5'])).toEqual([])
    expect(sansEndingWithUserMove(repertoire, ['e6', 'Nc3', 'Nf6'])).toEqual(['e6', 'Nc3'])
    expect(sansEndingWithUserMove(repertoire, ['e6', 'Nc3'])).toEqual(['e6', 'Nc3'])
  })
})
