import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { positionKey } from 'src/utils/chess/position'
import { createChain } from 'src/utils/repertoire/chains'
import { buildChainTree, chainTreeLevels, opponentMoveFens } from 'src/utils/repertoire/chainTree'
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
    expect(tree.children[0]?.children).toEqual([])
    expect(tree.children[1]?.moves).toEqual(['2. e6', '3. Nf3'])
  })

  it('hides an opponent move when the branch has no reply of mine', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const tree = buildChainTree(side, [createChain(side.id, side.startSans, ['Nf6'])])

    expect(tree.children).toEqual([])
  })

  it('shows an unplayed opponent move when the branch has my replies', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const tree = buildChainTree(side, [
      createChain(side.id, side.startSans, ['e6', 'Nc3']),
      createChain(side.id, side.startSans, ['Nf6']),
    ])

    expect(tree.children.map((node) => node.label)).toEqual(['2. e6 3. Nc3', '2. Nf6'])
    expect(tree.children[1]).toEqual(
      expect.objectContaining({
        incomplete: true,
        sans: ['Nf6'],
        children: [],
      }),
    )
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
    expect(tree.children[0]?.children).toEqual([])
  })

  it('shows most-played unplayed moves when the branch has my replies', () => {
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

  it('hides unplayed opponent moves deeper in a branch with no reply of mine', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const afterNc3 = positionKey(fenAfter([...side.startSans, 'e6', 'Nc3']))
    const tree = buildChainTree(
      side,
      [createChain(side.id, side.startSans, ['e6', 'Nc3'])],
      {
        [afterNc3]: [{ san: 'Nf6', games: 50 }],
      },
    )

    expect(tree.children[0]?.children).toEqual([])
  })
})

describe('chainTreeLevels', () => {
  it('labels expandable levels with my move numbers', () => {
    const side = repertoire('white', ['d4', 'd5', 'c4'])
    const tree = buildChainTree(side, [
      createChain(side.id, side.startSans, ['e6', 'Nc3', 'Nf6', 'e3']),
      createChain(side.id, side.startSans, ['c6', 'Nf3']),
    ])

    expect(chainTreeLevels(side.startSans, tree)).toEqual([
      { moveNumber: 3, parentValues: ['start'] },
      { moveNumber: 4, parentValues: ['e6 Nc3 '] },
    ])
  })

  it('uses my first move number for a black repertoire', () => {
    const side = repertoire('black', ['e4'])
    const tree = buildChainTree(side, [
      createChain(side.id, side.startSans, ['c5', 'Nf3', 'd6']),
    ])

    expect(chainTreeLevels(side.startSans, tree).map((level) => level.moveNumber)).toEqual([1, 2])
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
