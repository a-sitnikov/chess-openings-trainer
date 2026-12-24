import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { positionKey } from 'src/utils/chess/position'
import { createChain } from 'src/utils/repertoire/chains'
import { buildChainTree, opponentMoveFens } from 'src/utils/repertoire/chainTree'
import type { RepertoireMeta } from 'src/utils/repertoire/types'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

function repertoire(
  color: RepertoireMeta['color'],
  startSans: string[],
): Pick<RepertoireMeta, 'id' | 'color' | 'startSans'> {
  return { id: 'rep-1', color, startSans }
}

describe('buildChainTree', () => {
  it('pairs opponent and my moves and keeps shared prefixes together', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const tree = buildChainTree(side, [
      createChain(side.id, side.startSans, ['e6', 'Nc3', 'Nf6']),
      createChain(side.id, side.startSans, ['e6', 'Nf3']),
      createChain(side.id, side.startSans, ['c6', 'Nf3']),
    ])

    expect(tree.label).toBe('1. d4 d5 2. c4')
    expect(tree.children.map((node) => node.label)).toEqual([
      '2. e6 3. Nc3',
      '2. e6 3. Nf3',
      '2. c6 3. Nf3',
    ])
    expect(tree.children[0]?.children.map((node) => node.label)).toEqual(['3. Nf6'])
    expect(tree.children[0]?.children[0]?.incomplete).toBe(true)
    expect(tree.children[1]?.incomplete).toBe(false)
  })

  it('shows a lone opponent move when my reply is missing', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const tree = buildChainTree(side, [createChain(side.id, side.startSans, ['Nf6'])])

    expect(tree.children).toEqual([
      expect.objectContaining({
        label: '2. Nf6',
        incomplete: true,
        sans: ['Nf6'],
        children: [],
      }),
    ])
  })

  it('starts with my move when it is my turn at the repertoire start', () => {
    const side = repertoire('white', [])
    const tree = buildChainTree(side, [createChain(side.id, side.startSans, ['e4', 'e5', 'Nf3'])])

    expect(tree.label).toBe('')
    expect(tree.children.map((node) => node.label)).toEqual(['1. e4'])
    expect(tree.children[0]?.children.map((node) => node.label)).toEqual(['1. e5 2. Nf3'])
  })

  it('pairs black repertoire moves after the starting line', () => {
    const side = repertoire('black', ['e4', 'c5'])
    const tree = buildChainTree(side, [
      createChain(side.id, side.startSans, ['Nf3', 'd6', 'd4']),
    ])

    expect(tree.children.map((node) => node.label)).toEqual(['2. Nf3 2. d6'])
    expect(tree.children[0]?.children.map((node) => node.label)).toEqual(['3. d4'])
    expect(tree.children[0]?.children[0]?.incomplete).toBe(true)
  })

  it('adds most-played opponent moves that have no saved reply', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const startKey = positionKey(fenAfter(side.startSans))
    const tree = buildChainTree(
      side,
      [createChain(side.id, side.startSans, ['e6', 'Nc3'])],
      {
        [startKey]: [
          { san: 'e6', games: 80 },
          { san: 'c5', games: 40 },
          { san: 'Nf6', games: 25 },
        ],
      },
    )

    expect(tree.children.map((node) => node.label)).toEqual(['2. e6 3. Nc3', '2. c5', '2. Nf6'])
    expect(tree.children.map((node) => node.opponentGames)).toEqual([80, 40, 25])
    expect(tree.children[1]?.incomplete).toBe(true)
    expect(tree.children[2]?.incomplete).toBe(true)
  })
})

describe('opponentMoveFens', () => {
  it('collects positions where the opponent is to move', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const fens = opponentMoveFens(side, [
      createChain(side.id, side.startSans, ['e6', 'Nc3', 'Nf6']),
      createChain(side.id, side.startSans, ['e6', 'Nf3']),
    ])

    expect(fens).toEqual([
      fenAfter(['d4', 'd5', 'c4']),
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nc3']),
      fenAfter(['d4', 'd5', 'c4', 'e6', 'Nf3']),
    ])
  })
})
