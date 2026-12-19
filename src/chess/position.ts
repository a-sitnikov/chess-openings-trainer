import { Chess, type Square } from 'chess.js'

export type Color = 'white' | 'black'

export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

export function chessFromFen(fen: string): Chess {
  return new Chess(fen)
}

export function playSan(fen: string, san: string): { fen: string; san: string; uci: string } {
  const chess = chessFromFen(fen)
  const move = chess.move(san)
  return {
    fen: chess.fen(),
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion ?? ''}`,
  }
}

export function playUci(fen: string, uci: string): { fen: string; san: string; uci: string } {
  const chess = chessFromFen(fen)
  const from = uci.slice(0, 2) as Square
  const to = uci.slice(2, 4) as Square
  const promotion = uci.length > 4 ? uci[4] : undefined
  const move = chess.move({ from, to, promotion })
  return {
    fen: chess.fen(),
    san: move.san,
    uci: `${move.from}${move.to}${move.promotion ?? ''}`,
  }
}

export function sideToMove(fen: string): Color {
  return fen.split(' ')[1] === 'b' ? 'black' : 'white'
}

export function fullmoveNumber(fen: string): number {
  return Number(fen.split(' ')[5] ?? '1')
}

export function applySans(sans: string[]): Chess {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess
}

export function formatMoveList(sans: string[]): string {
  return sans
    .map((san, index) => (index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ${san}` : san))
    .join(' ')
}

export function formatLastMoves(sans: string[], count = 6): string {
  const start = Math.max(0, sans.length - count)
  const body = sans
    .slice(start)
    .map((san, offset) => {
      const index = start + offset
      const moveNo = Math.floor(index / 2) + 1
      if (start === 0) {
        return index % 2 === 0 ? `${moveNo}. ${san}` : san
      }
      if (index % 2 === 0) return `${moveNo}. ${san}`
      return san
    })
    .join(' ')
  return start === 0 ? body : `... ${body}`
}

export function legalDests(fen: string): Map<string, string[]> {
  const chess = chessFromFen(fen)
  const dests = new Map<string, string[]>()
  for (const move of chess.moves({ verbose: true })) {
    const list = dests.get(move.from) ?? []
    list.push(move.to)
    dests.set(move.from, list)
  }
  return dests
}

export function sanFromSquares(fen: string, from: string, to: string): string | null {
  const chess = chessFromFen(fen)
  const match = chess
    .moves({ verbose: true })
    .find((move) => move.from === from && move.to === to)
  if (!match) return null
  const played = chess.move({
    from: from as Square,
    to: to as Square,
    promotion: match.promotion ? 'q' : undefined,
  })
  return played.san
}

export function moveFromSan(fen: string, san: string): { from: string; to: string } {
  const chess = chessFromFen(fen)
  const move = chess.move(san)
  return { from: move.from, to: move.to }
}

export function arrowsForSans(fen: string, sans: string[]): Array<{ from: string; to: string }> {
  return sans.map((san) => moveFromSan(fen, san))
}

export function lastMoveSquares(sans: string[]): [string, string] | undefined {
  if (sans.length === 0) return undefined
  const chess = applySans(sans.slice(0, -1))
  const move = chess.move(sans[sans.length - 1]!)
  return [move.from, move.to]
}
