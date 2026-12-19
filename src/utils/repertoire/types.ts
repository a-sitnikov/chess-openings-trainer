import type { Color } from '../chess/position'

export interface RepertoireNode {
  key: string
  fen: string
  moves: Record<string, string>
}

export interface RepertoireMeta {
  id: string
  name: string
  color: Color
  startSans: string[]
}

export interface Repertoire extends RepertoireMeta {
  nodes: Record<string, RepertoireNode>
}

export type MoveRole = 'user' | 'opponent'

export interface MoveRow {
  repertoireId: string
  fenKey: string
  fen: string
  san: string
  destFenKey: string
  destFen: string
  role: MoveRole
}

export interface CreateRepertoireInput {
  name: string
  color: Color
  startSans: string[]
}
