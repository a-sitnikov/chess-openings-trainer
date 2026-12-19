import { Chess } from 'chess.js'
import {
  applySans,
  playSan,
  positionKey,
  sideToMove,
  type Color,
} from '../chess/position'
import type { CreateRepertoireInput, Repertoire, RepertoireMeta, RepertoireNode } from './types'

export type { CreateRepertoireInput, Repertoire, RepertoireMeta, RepertoireNode }

function newId(): string {
  return crypto.randomUUID()
}

function ensureNode(repertoire: Repertoire, fen: string): RepertoireNode {
  const key = positionKey(fen)
  const existing = repertoire.nodes[key]
  if (existing) return existing
  const node: RepertoireNode = { key, fen, moves: {} }
  repertoire.nodes[key] = node
  return node
}

export function createRepertoire(input: CreateRepertoireInput): Repertoire {
  const repertoire: Repertoire = {
    id: newId(),
    name: input.name,
    color: input.color,
    startSans: [...input.startSans],
    nodes: {},
  }
  const start = applySans(input.startSans)
  ensureNode(repertoire, start.fen())
  return repertoire
}

export function startFen(repertoire: RepertoireMeta): string {
  return applySans(repertoire.startSans).fen()
}

export function startKey(repertoire: RepertoireMeta): string {
  return positionKey(startFen(repertoire))
}

export function addMove(repertoire: Repertoire, fen: string, san: string): string {
  const from = ensureNode(repertoire, fen)
  const played = playSan(fen, san)
  from.moves[played.san] = positionKey(played.fen)
  ensureNode(repertoire, played.fen)
  return played.san
}

export function saveLine(repertoire: Repertoire, sans: string[]): void {
  const chess = new Chess()
  for (const san of sans) {
    const fen = chess.fen()
    const played = chess.move(san)
    addMove(repertoire, fen, played.san)
  }
}

export function saveFromStart(repertoire: Repertoire, sans: string[]): void {
  const chess = new Chess(startFen(repertoire))
  for (const san of sans) {
    const fen = chess.fen()
    const played = chess.move(san)
    addMove(repertoire, fen, played.san)
  }
}

export function sansEndingWithUserMove(repertoire: Repertoire, sans: string[]): string[] {
  const chess = new Chess(startFen(repertoire))
  let end = 0
  for (const [index, san] of sans.entries()) {
    const mover = sideToMove(chess.fen())
    chess.move(san)
    if (mover === repertoire.color) end = index + 1
  }
  return sans.slice(0, end)
}

export function isLineSaved(repertoire: Repertoire, sans: string[]): boolean {
  const chess = new Chess(startFen(repertoire))
  for (const san of sans) {
    const node = repertoire.nodes[positionKey(chess.fen())]
    if (!node?.moves[san]) return false
    chess.move(san)
  }
  return true
}

export function reachableKeys(repertoire: Repertoire): Set<string> {
  const start = startKey(repertoire)
  const seen = new Set<string>([start])
  const queue = [start]

  while (queue.length > 0) {
    const key = queue.shift()
    if (!key) break
    const node = repertoire.nodes[key]
    if (!node) continue
    for (const child of Object.values(node.moves)) {
      if (seen.has(child)) continue
      seen.add(child)
      queue.push(child)
    }
  }

  return seen
}

export function pruneUnreachable(repertoire: Repertoire): void {
  const keep = reachableKeys(repertoire)
  for (const key of Object.keys(repertoire.nodes)) {
    if (!keep.has(key)) delete repertoire.nodes[key]
  }
}

export function nodeAt(repertoire: Repertoire, key: string): RepertoireNode | undefined {
  return repertoire.nodes[key]
}

export function childMoves(repertoire: Repertoire, key: string): string[] {
  return Object.keys(repertoire.nodes[key]?.moves ?? {})
}

export function acceptedMoves(repertoire: Repertoire, key: string): string[] {
  const node = repertoire.nodes[key]
  if (!node) return []
  if (sideToMove(node.fen) !== repertoire.color) return []
  return childMoves(repertoire, key)
}

export function opponentMoves(repertoire: Repertoire, key: string): string[] {
  const node = repertoire.nodes[key]
  if (!node) return []
  if (sideToMove(node.fen) === repertoire.color) return []
  return childMoves(repertoire, key)
}

export function findPath(repertoire: Repertoire, targetKey: string): string[] | null {
  const start = startKey(repertoire)
  if (start === targetKey) return []

  const queue: Array<{ key: string; path: string[] }> = [{ key: start, path: [] }]
  const seen = new Set<string>([start])

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    const node = repertoire.nodes[current.key]
    if (!node) continue
    for (const [san, child] of Object.entries(node.moves)) {
      if (seen.has(child)) continue
      const path = [...current.path, san]
      if (child === targetKey) return path
      seen.add(child)
      queue.push({ key: child, path })
    }
  }

  return null
}

export function userTurn(fen: string, color: Color): boolean {
  return sideToMove(fen) === color
}

export function listUserPositions(repertoire: Repertoire): string[] {
  const reachable = reachableKeys(repertoire)
  return Object.values(repertoire.nodes)
    .filter(
      (node) =>
        reachable.has(node.key) &&
        sideToMove(node.fen) === repertoire.color &&
        Object.keys(node.moves).length > 0,
    )
    .map((node) => node.key)
}
