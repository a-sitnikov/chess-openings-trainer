export interface RankedMove {
  san: string
  uci: string
  rank: number
  evalText: string
}

export interface EngineApi {
  bestMove(fen: string, depth?: number): Promise<string>
  rankMoves(fen: string, multipv?: number, depth?: number): Promise<RankedMove[]>
}
