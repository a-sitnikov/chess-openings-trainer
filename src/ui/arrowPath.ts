import type { Color } from '../utils/chess/position'

export function squareCenter(square: string, orientation: Color): { x: number; y: number } {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  if (orientation === 'white') {
    return { x: file + 0.5, y: 7.5 - rank }
  }
  return { x: 7.5 - file, y: rank + 0.5 }
}

export function arrowPath(
  from: string,
  to: string,
  orientation: Color,
  shaftWidth: number,
): string {
  const start = squareCenter(from, orientation)
  const end = squareCenter(to, orientation)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  if (length === 0) return ''

  const ux = dx / length
  const uy = dy / length
  const px = -uy
  const py = ux
  const headLength = Math.min(shaftWidth * 3, length * 0.45)
  const headWidth = shaftWidth * 4
  const tipInset = 10 / 64
  const tip = {
    x: end.x - ux * tipInset,
    y: end.y - uy * tipInset,
  }
  const base = {
    x: tip.x - ux * headLength,
    y: tip.y - uy * headLength,
  }
  const halfShaft = shaftWidth / 2
  const halfHead = headWidth / 2

  const points = [
    [start.x + px * halfShaft, start.y + py * halfShaft],
    [base.x + px * halfShaft, base.y + py * halfShaft],
    [base.x + px * halfHead, base.y + py * halfHead],
    [tip.x, tip.y],
    [base.x - px * halfHead, base.y - py * halfHead],
    [base.x - px * halfShaft, base.y - py * halfShaft],
    [start.x - px * halfShaft, start.y - py * halfShaft],
  ]

  return `M${points.map(([x, y]) => `${x} ${y}`).join('L')}Z`
}
