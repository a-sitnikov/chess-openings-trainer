import { applySans } from '../chess/position'
import { createCard, dueQueue, type SrsCard } from '../srs/schedule'
import type { Chain, CreateRepertoireInput, RepertoireMeta } from './types'

export type SaveAction = 'create' | 'update' | 'saved' | 'disabled'

export function createRepertoire(input: CreateRepertoireInput): RepertoireMeta {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    color: input.color,
    startSans: [...input.startSans],
  }
}

export function startFen(repertoire: RepertoireMeta): string {
  return applySans(repertoire.startSans).fen()
}

export function chainLastFen(startSans: string[], sans: string[]): string {
  return applySans([...startSans, ...sans]).fen()
}

export function createChain(repertoireId: string, startSans: string[], sans: string[]): Chain {
  return {
    id: crypto.randomUUID(),
    repertoireId,
    sans: [...sans],
    lastFen: chainLastFen(startSans, sans),
  }
}

export function saveAction(chain: Chain | null, sans: string[]): SaveAction {
  if (sans.length === 0) return 'disabled'
  if (!chain) return 'create'
  if (sameSans(chain.sans, sans)) return 'saved'
  if (isPrefix(sans, chain.sans)) return 'disabled'
  if (followsThroughLastMove(chain.sans, sans)) return 'update'
  return 'create'
}

export function pickDueChain(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): Chain | null {
  const queued = dueQueue(cardsFor(chains, cards, now), now, chains.length)
  const next = queued[0]
  if (!next) return null
  return chains.find((chain) => chain.id === next.key) ?? null
}

export function pickEditChain(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): Chain | null {
  const due = pickDueChain(chains, cards, now)
  if (due) return due
  if (chains.length === 0) return null
  return [...chains].sort((left, right) => {
    const leftCard = cards[left.id]
    const rightCard = cards[right.id]
    return (
      (leftCard?.dueAt ?? 0) - (rightCard?.dueAt ?? 0) ||
      (leftCard?.rank ?? 0) - (rightCard?.rank ?? 0) ||
      left.id.localeCompare(right.id)
    )
  })[0] ?? null
}

function cardsFor(
  chains: Chain[],
  cards: Record<string, SrsCard>,
  now: number,
): SrsCard[] {
  return chains.map((chain) => cards[chain.id] ?? createCard(chain.id, now))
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
