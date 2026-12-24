import { applySans, formatMoveList, positionKey, sideToMove } from '../chess/position'
import { chainMoves, chainSans, nextChainMoves } from './chains'
import type { Chain, RepertoireMeta } from './types'

export interface ChainTreeNode {
  value: string
  label: string
  moves: string[]
  sans: string[]
  incomplete: boolean
  opponentGames?: number
  children: ChainTreeNode[]
}

export interface OpponentMostPlayedMove {
  san: string
  games: number
}

export interface ChainTreeLevel {
  moveNumber: number
  parentValues: string[]
}

type RepertoireSide = Pick<RepertoireMeta, 'color' | 'startSans'>

export function opponentMoveFens(side: RepertoireSide, chains: Chain[]): string[] {
  const fens: string[] = []
  const seen = new Set<string>()

  function add(sans: string[]) {
    const fen = fenAt(side, sans)
    if (sideToMove(fen) === side.color) return
    const key = positionKey(fen)
    if (seen.has(key)) return
    seen.add(key)
    fens.push(fen)
  }

  add([])
  for (const chain of chains) {
    const moves = chainMoves(chain.sans)
    for (let ply = 1; ply <= moves.length; ply += 1) {
      add(moves.slice(0, ply))
    }
  }

  return fens
}

export function buildChainTree(
  side: RepertoireSide,
  chains: Chain[],
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]> = {},
): ChainTreeNode {
  return {
    value: 'start',
    label: formatMoveList(side.startSans),
    moves: [formatMoveList(side.startSans)],
    sans: [],
    incomplete: false,
    children: childNodes(side, chains, [], mostPlayedByFen),
  }
}

export function chainTreeLevels(startSans: string[], root: ChainTreeNode): ChainTreeLevel[] {
  const parentsByMove = new Map<number, string[]>()

  function walk(node: ChainTreeNode) {
    if (node.children.length === 0) return
    const completeChild = node.children.find((child) => !child.incomplete)
    if (completeChild) {
      const moveNumber = Math.floor((startSans.length + completeChild.sans.length - 1) / 2) + 1
      parentsByMove.set(moveNumber, [...(parentsByMove.get(moveNumber) ?? []), node.value])
    }
    for (const child of node.children) walk(child)
  }

  walk(root)
  return [...parentsByMove.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([moveNumber, parentValues]) => ({ moveNumber, parentValues }))
}

function fenAt(side: RepertoireSide, sans: string[]): string {
  return applySans([...side.startSans, ...sans]).fen()
}

function formatBlockMoves(startSans: string[], sans: string[], moveCount: number): string[] {
  const full = [...startSans, ...sans]
  const from = full.length - moveCount
  return full.slice(from).map((san, offset) => {
    const index = from + offset
    return `${Math.floor(index / 2) + 1}. ${san}`
  })
}

function formatBlockLabel(startSans: string[], sans: string[], moveCount: number): string {
  return formatBlockMoves(startSans, sans, moveCount).join(' ')
}

function childNodes(
  side: RepertoireSide,
  chains: Chain[],
  sans: string[],
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]>,
): ChainTreeNode[] {
  if (sideToMove(fenAt(side, sans)) === side.color) {
    return nextChainMoves(chains, sans).map((san) =>
      myMoveNode(side, chains, sans, san, mostPlayedByFen),
    )
  }

  const moves = opponentMoves(side, chains, sans, mostPlayedByFen)
  const showUnplayed = moves.some(
    (opponentSan) => nextChainMoves(chains, [...sans, opponentSan]).length > 0,
  )

  return moves.flatMap((opponentSan) => {
    const afterOpponent = [...sans, opponentSan]
    const replies = nextChainMoves(chains, afterOpponent)
    const games = opponentGames(side, sans, opponentSan, mostPlayedByFen)
    if (replies.length === 0) {
      if (!showUnplayed) return []
      return [
        {
          value: chainSans(afterOpponent),
          label: formatBlockLabel(side.startSans, afterOpponent, 1),
          moves: formatBlockMoves(side.startSans, afterOpponent, 1),
          sans: afterOpponent,
          incomplete: true,
          opponentGames: games,
          children: [],
        },
      ]
    }

    return replies.map((mySan) =>
      pairedNode(side, chains, afterOpponent, mySan, games, mostPlayedByFen),
    )
  })
}

function opponentMoves(
  side: RepertoireSide,
  chains: Chain[],
  sans: string[],
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]>,
): string[] {
  const ordered: string[] = []
  const seen = new Set<string>()
  for (const san of [
    ...(mostPlayedByFen[positionKey(fenAt(side, sans))] ?? []).map((move) => move.san),
    ...nextChainMoves(chains, sans),
  ]) {
    if (seen.has(san)) continue
    seen.add(san)
    ordered.push(san)
  }
  return ordered
}

function myMoveNode(
  side: RepertoireSide,
  chains: Chain[],
  prefix: string[],
  san: string,
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]>,
): ChainTreeNode {
  const sans = [...prefix, san]
  return {
    value: chainSans(sans),
    label: formatBlockLabel(side.startSans, sans, 1),
    moves: formatBlockMoves(side.startSans, sans, 1),
    sans,
    incomplete: false,
    children: childNodes(side, chains, sans, mostPlayedByFen),
  }
}

function pairedNode(
  side: RepertoireSide,
  chains: Chain[],
  afterOpponent: string[],
  mySan: string,
  games: number | undefined,
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]>,
): ChainTreeNode {
  const sans = [...afterOpponent, mySan]
  return {
    value: chainSans(sans),
    label: formatBlockLabel(side.startSans, sans, 2),
    moves: formatBlockMoves(side.startSans, sans, 2),
    sans,
    incomplete: false,
    opponentGames: games,
    children: childNodes(side, chains, sans, mostPlayedByFen),
  }
}

function opponentGames(
  side: RepertoireSide,
  sans: string[],
  opponentSan: string,
  mostPlayedByFen: Record<string, OpponentMostPlayedMove[]>,
): number | undefined {
  return mostPlayedByFen[positionKey(fenAt(side, sans))]?.find((move) => move.san === opponentSan)
    ?.games
}
