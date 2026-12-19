import type { Color } from '../chess/position'

export interface RepertoireNode {
  key: string
  fen: string
  moves: Record<string, string>
}

export interface Repertoire {
  id: string
  name: string
  color: Color
  startSans: string[]
  n: number
  nodes: Record<string, RepertoireNode>
}

export interface CreateRepertoireInput {
  name: string
  color: Color
  startSans: string[]
  n: number
}
