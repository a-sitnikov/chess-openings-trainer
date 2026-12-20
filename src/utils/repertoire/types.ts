import type { Color } from '../chess/position'

export interface RepertoireMeta {
  id: string
  name: string
  color: Color
  startSans: string[]
}

export interface CreateRepertoireInput {
  name: string
  color: Color
  startSans: string[]
}

export interface Chain {
  id: string
  repertoireId: string
  sans: string[]
  lastFen: string
}
