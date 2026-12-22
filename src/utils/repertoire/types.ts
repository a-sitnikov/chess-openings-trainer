import type { Color } from '../chess/position'

export interface RepertoireMeta {
  id: string
  name: string
  color: Color
  startSans: string[]
  total: number
}

export interface CreateRepertoireInput {
  name: string
  color: Color
  startSans: string[]
}

export interface Chain {
  repertoireId: string
  sans: string
  lastFen: string
}
