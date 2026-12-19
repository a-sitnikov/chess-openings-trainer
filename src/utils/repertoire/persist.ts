import { applySans, positionKey, sideToMove } from '../chess/position'
import type { MoveRow, Repertoire, RepertoireMeta, RepertoireNode } from './types'

export function repertoireMeta(repertoire: RepertoireMeta): RepertoireMeta {
  return {
    id: repertoire.id,
    name: repertoire.name,
    color: repertoire.color,
    startSans: [...repertoire.startSans],
  }
}

export function movesFromTree(repertoire: Repertoire): MoveRow[] {
  const rows: MoveRow[] = []
  for (const node of Object.values(repertoire.nodes)) {
    const role = sideToMove(node.fen) === repertoire.color ? 'user' : 'opponent'
    for (const [san, destFenKey] of Object.entries(node.moves)) {
      const dest = repertoire.nodes[destFenKey]
      rows.push({
        repertoireId: repertoire.id,
        fenKey: node.key,
        fen: node.fen,
        san,
        destFenKey,
        destFen: dest?.fen ?? destFenKey,
        role,
      })
    }
  }
  return rows
}

export function treeFromMoves(meta: RepertoireMeta, rows: MoveRow[]): Repertoire {
  const repertoire: Repertoire = {
    ...repertoireMeta(meta),
    nodes: {},
  }
  const startFen = applySans(meta.startSans).fen()
  ensureNode(repertoire, positionKey(startFen), startFen)

  for (const row of rows) {
    const from = ensureNode(repertoire, row.fenKey, row.fen)
    from.moves[row.san] = row.destFenKey
    ensureNode(repertoire, row.destFenKey, row.destFen)
  }

  return repertoire
}

function ensureNode(repertoire: Repertoire, key: string, fen: string): RepertoireNode {
  const existing = repertoire.nodes[key]
  if (existing) return existing
  const node: RepertoireNode = { key, fen, moves: {} }
  repertoire.nodes[key] = node
  return node
}
