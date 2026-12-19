import { describe, expect, it } from 'vitest'
import { arrowPath, squareCenter } from '../../ui/arrowPath'

describe('squareCenter', () => {
  it('places b1 on the bottom rank for white', () => {
    expect(squareCenter('b1', 'white')).toEqual({ x: 1.5, y: 7.5 })
  })

  it('flips b1 to the top-right area for black', () => {
    expect(squareCenter('b1', 'black')).toEqual({ x: 6.5, y: 0.5 })
  })
})

function pathPoints(d: string): Array<{ x: number; y: number }> {
  return [...d.matchAll(/-?\d*\.?\d+/g)].reduce<Array<{ x: number; y: number }>>(
    (points, match, index, values) => {
      if (index % 2 === 1) {
        points.push({ x: Number(values[index - 1]![0]), y: Number(match[0]) })
      }
      return points
    },
    [],
  )
}

describe('arrowPath', () => {
  it('draws the shaft and head as one closed path', () => {
    const d = arrowPath('b1', 'c3', 'white', 0.1)

    expect(d.startsWith('M')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    expect(d.match(/M/g)).toHaveLength(1)
  })

  it('uses a pointer about four times wider than the shaft', () => {
    const shaftWidth = 0.1
    const points = pathPoints(arrowPath('e2', 'e4', 'white', shaftWidth))
    const leftWing = points[2]!
    const rightWing = points[4]!
    const headWidth = Math.hypot(leftWing.x - rightWing.x, leftWing.y - rightWing.y)

    expect(headWidth).toBeCloseTo(shaftWidth * 4)
  })
})
