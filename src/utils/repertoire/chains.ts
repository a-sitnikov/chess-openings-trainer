import { applySans, sideToMove } from '../chess/position'
import { createCard, dueQueue, type SrsCard } from '../srs/schedule'
import type { Chain, CreateRepertoireInput, RepertoireMeta } from './types'

type RepertoireSide = Pick<RepertoireMeta, 'color' | 'startSans'>

export type SaveAction = 'create' | 'update' | 'saved' | 'disabled'

export function createRepertoire(input: CreateRepertoireInput): RepertoireMeta {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    color: input.color,
    startSans: [...input.startSans],
    total: 0,
  }
}

export function startFen(repertoire: RepertoireMeta): string {
  return applySans(repertoire.startSans).fen()
}

export function chainLastFen(startSans: string[], sans: string[]): string {
  return applySans([...startSans, ...sans]).fen()
}

export function chainSans(moves: string[]): string {
  if (moves.length === 0) return ''
  return `${moves.join(' ')} `
}

export function chainMoves(sans: string): string[] {
  if (!sans) return []
  return (sans.endsWith(' ') ? sans.slice(0, -1) : sans).split(' ')
}

export function createChain(repertoireId: string, startSans: string[], sans: string[]): Chain {
  return {
    repertoireId,
    sans: chainSans(sans),
    lastFen: chainLastFen(startSans, sans),
  }
}

export function chainsMatchingPrefix(chains: Chain[], sans: string[]): Chain[] {
  const prefix = chainSans(sans)
  if (!prefix) return chains
  return chains.filter((chain) => chain.sans.startsWith(prefix))
}

export function nextChainMoves(chains: Chain[], sans: string[]): string[] {
  const moves = new Set<string>()
  for (const chain of chainsMatchingPrefix(chains, sans)) {
    const movesList = chainMoves(chain.sans)
    if (movesList[sans.length]) moves.add(movesList[sans.length]!)
  }
  return [...moves]
}

export function currentChainMove(chain: Chain | null, sans: string[]): string | undefined {
  if (!chain) return undefined
  const moves = chainMoves(chain.sans)
  if (sans.length >= moves.length) return undefined
  if (!sans.every((san, index) => moves[index] === san)) return undefined
  return moves[sans.length]
}

export function chainMovesOnLine(chain: Chain | null, sans: string[]): string[] | null {
  if (!chain || !isPrefixOrSame(chain, sans)) return null
  return chainMoves(chain.sans)
}

export function saveAction(
  chain: Chain | null,
  sans: string[],
  chains: Chain[] = [],
  side: RepertoireSide,
): SaveAction {
  if (sans.length === 0) return 'disabled'
  const prefixMatches = chainsMatchingPrefix(chains, sans)
  if (prefixMatches.some((item) => item.sans === chainSans(sans))) return 'saved'
  if (prefixMatches.some((item) => chainMoves(item.sans).length > sans.length)) return 'disabled'
  if (firstMyMoveConflictPly(side, sans, chains) !== null) return 'update'
  if (!chain) return 'create'
  const chainMovesList = chainMoves(chain.sans)
  if (sameSans(chainMovesList, sans)) return 'saved'
  if (isPrefix(sans, chainMovesList)) return 'disabled'
  if (followsThroughLastMove(chainMovesList, sans)) return 'update'
  return 'create'
}

export function chainsForUpdate(
  repertoire: RepertoireMeta,
  chain: Chain | null,
  sans: string[],
  chains: Chain[],
): Chain[] {
  const ply = firstMyMoveConflictPly(repertoire, sans, chains)
  if (ply === null) return chain ? [chain] : []
  return chainsMatchingPrefix(chains, sans.slice(0, ply)).filter(
    (item) => chainMoves(item.sans).length > ply,
  )
}

export function replacementChains(
  repertoire: RepertoireMeta,
  chain: Chain | null,
  sans: string[],
  chains: Chain[],
): Chain[] {
  const next = createChain(repertoire.id, repertoire.startSans, sans)
  const ply = firstMyMoveConflictPly(repertoire, sans, chains)
  if (ply === null) return [next]
  return dropPrefixChains([
    next,
    ...chainsForUpdate(repertoire, chain, sans, chains)
      .filter((item) => item.sans !== chain?.sans)
      .map(() => createChain(repertoire.id, repertoire.startSans, sans.slice(0, ply + 1))),
  ])
}

export function pickChainForLine(
  chains: Chain[],
  current: Chain | null,
  sans: string[],
): Chain | null {
  if (sans.length === 0) return current
  if (current && isPrefixOrSame(current, sans)) return current
  const prefixMatches = chainsMatchingPrefix(chains, sans)
  const exact = prefixMatches.find((chain) => chain.sans === chainSans(sans))
  if (exact) return exact
  if (current && lineBelongsToChain(current, sans)) return current
  if (current && prefixMatches.some((chain) => chain.sans === current.sans)) return current
  return prefixMatches[0] ?? current
}

export function pickDueChain(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): Chain | null {
  const queue = dueQueue(cardsFor(chains, cards, now), now, chains.length)
  const first = queue[0]
  if (!first) return null
  const tied = queue.filter((card) => sameDuePriority(card, first))
  const next = tied[Math.floor(Math.random() * tied.length)]
  if (!next) return null
  return chains.find((chain) => chain.sans === next.key) ?? null
}

export function chainFromInitial(chains: Chain[], initialSans: string[]): Chain | null {
  if (initialSans.length === 0) return null
  const matches = chainsMatchingPrefix(chains, initialSans)
  return (
    matches.find((chain) => chain.sans === chainSans(initialSans)) ?? matches[0] ?? null
  )
}

export function pickEditChain(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): Chain | null {
  const due = dueQueue(cardsFor(chains, cards, now), now, chains.length)[0]
  if (due) return chains.find((chain) => chain.sans === due.key) ?? null
  if (chains.length === 0) return null
  return [...chains].sort((left, right) => {
    const leftCard = cards[left.sans]
    const rightCard = cards[right.sans]
    return (
      (leftCard?.dueAt ?? 0) - (rightCard?.dueAt ?? 0) ||
      (leftCard?.rank ?? 0) - (rightCard?.rank ?? 0) ||
      left.sans.localeCompare(right.sans)
    )
  })[0] ?? null
}

function cardsFor(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): SrsCard[] {
  return chains.map((chain) => cards[chain.sans] ?? createCard(chain.sans, now))
}

function sameDuePriority(left: SrsCard, right: SrsCard): boolean {
  const leftNew = left.reps === 0 && left.rank === 0
  const rightNew = right.reps === 0 && right.rank === 0
  if (leftNew || rightNew) return leftNew && rightNew
  return left.dueAt === right.dueAt && left.rank === right.rank
}

function sameSans(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((san, index) => san === right[index])
}

function isPrefix(prefix: string[], line: string[]): boolean {
  return prefix.length < line.length && prefix.every((san, index) => san === line[index])
}

function followsThroughLastMove(chainSans: string[], sans: string[]): boolean {
  if (chainSans.length === 0 || sans.length < chainSans.length) return false
  return chainSans.slice(0, -1).every((san, index) => san === sans[index])
}

function firstMyMoveConflictPly(
  side: RepertoireSide,
  sans: string[],
  chains: Chain[],
): number | null {
  for (let ply = 0; ply < sans.length; ply += 1) {
    if (sideToMove(applySans([...side.startSans, ...sans.slice(0, ply)]).fen()) !== side.color) {
      continue
    }
    if (nextChainMoves(chains, sans.slice(0, ply)).some((move) => move !== sans[ply])) {
      return ply
    }
  }
  return null
}

function dropPrefixChains(chains: Chain[]): Chain[] {
  const unique = [...new Map(chains.map((chain) => [chain.sans, chain])).values()]
  return unique.filter(
    (chain) =>
      !unique.some((other) => other.sans !== chain.sans && other.sans.startsWith(chain.sans)),
  )
}

function isPrefixOrSame(chain: Chain, sans: string[]): boolean {
  const moves = chainMoves(chain.sans)
  return sameSans(moves, sans) || isPrefix(sans, moves)
}

function lineBelongsToChain(chain: Chain, sans: string[]): boolean {
  const moves = chainMoves(chain.sans)
  if (sameSans(moves, sans)) return true
  if (isPrefix(sans, moves)) return true
  if (moves.length < sans.length && moves.every((san, index) => san === sans[index])) {
    return true
  }
  return followsThroughLastMove(moves, sans)
}
