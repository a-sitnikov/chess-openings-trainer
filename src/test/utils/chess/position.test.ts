import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { arrowsForSans, formatLastMoves, formatMoveList, lastMoveSquares } from '../../../utils/chess/position'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

describe('formatMoveList', () => {
  it('adds move numbers in standard notation', () => {
    expect(formatMoveList(['d4', 'd5', 'c4', 'e6'])).toBe('1. d4 d5 2. c4 e6')
  })
})

describe('formatLastMoves', () => {
  it('prefixes long lines with ellipsis and spaced move numbers', () => {
    expect(formatLastMoves(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'])).toBe(
      '... d5 2. c4 e6 3. Nc3 Nf6 4. Nf3',
    )
    expect(formatLastMoves(['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'd6'])).toBe(
      '... 2. c4 e6 3. Nc3 Nf6 4. Nf3 d6',
    )
  })

  it('shows the full line when there are six or fewer half-moves', () => {
    expect(formatLastMoves(['d4', 'd5', 'c4', 'e6'])).toBe('1. d4 d5 2. c4 e6')
  })
})

describe('arrowsForSans', () => {
  it('maps saved SAN moves to board arrow squares', () => {
    const fen = fenAfter(['d4', 'd5', 'c4', 'e6'])
    expect(arrowsForSans(fen, ['Nc3', 'Nf3', 'e4'])).toEqual([
      { from: 'b1', to: 'c3' },
      { from: 'g1', to: 'f3' },
      { from: 'e2', to: 'e4' },
    ])
  })
})

describe('lastMoveSquares', () => {
  it('returns the from and to squares of the previous opponent move', () => {
    expect(lastMoveSquares(['d4', 'd5', 'c4', 'e6'])).toEqual(['e7', 'e6'])
    expect(lastMoveSquares(['d4', 'd5', 'c4', 'dxc4'])).toEqual(['d5', 'c4'])
  })
})
