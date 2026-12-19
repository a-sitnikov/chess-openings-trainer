import { useEffect, useRef } from 'react'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Key } from '@lichess-org/chessground/types'
import type { Color } from '../utils/chess/position'
import { glyphToSvg } from '@lichess-org/chessground/glyph'
import { legalDests, sanFromSquares, sideToMove } from '../utils/chess/position'
import { arrowPath } from './arrowPath'

const puzzleSuccessSvg = glyphToSvg(1)['✓']!(0)

const ARROW_BRUSHES = {
  green: { color: '#15781B', opacity: 1, width: 10 / 64 },
  paleGreen: { color: '#15781B', opacity: 0.4, width: 15 / 64 },
  gray: { color: '#8d8d8d', opacity: 0.7, width: 6 / 64 },
} as const

interface BoardProps {
  fen: string
  orientation: Color
  movableColor?: Color | 'both'
  lastMove?: [string, string]
  hintSquares?: string[]
  solveMoves?: Array<{ from: string; to: string }>
  arrows?: Array<{ from: string; to: string }>
  arrowBrush?: string
  successSquare?: string
  viewOnly?: boolean
  mini?: boolean
  onMove?: (san: string) => void
}

export function Board({
  fen,
  orientation,
  movableColor,
  lastMove,
  hintSquares = [],
  solveMoves = [],
  arrows = [],
  arrowBrush = 'green',
  successSquare,
  viewOnly = false,
  mini = false,
  onMove,
}: BoardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const apiRef = useRef<Api | null>(null)
  const overlayArrows = [
    ...solveMoves.map((move) => ({ ...move, brush: 'paleGreen' as const })),
    ...arrows.map((move) => ({
      ...move,
      brush: (arrowBrush === 'gray' ? 'gray' : 'green') as 'gray' | 'green',
    })),
  ]

  useEffect(() => {
    if (!ref.current) return
    apiRef.current = Chessground(ref.current, {
      fen,
      orientation,
      animation: { enabled: !mini, duration: 200 },
      coordinates: !mini,
    })
    return () => {
      apiRef.current?.destroy()
      apiRef.current = null
    }
  }, [])

  useEffect(() => {
    const api = apiRef.current
    if (!api) return
    const turn = sideToMove(fen)
    const dests = legalDests(fen)
    const color = movableColor ?? turn
    function afterHandle(orig: Key, dest: Key) {
      const san = sanFromSquares(fen, orig, dest)
      if (san) onMove?.(san)
    }

    api.set({
      fen,
      orientation,
      turnColor: turn,
      lastMove: lastMove as Key[] | undefined,
      viewOnly,
      animation: { enabled: !mini, duration: 200 },
      coordinates: !mini,
      movable: {
        free: false,
        color: viewOnly ? undefined : color,
        dests: dests as Map<Key, Key[]>,
        showDests: true,
        events: {
          after: afterHandle,
        },
      },
      drawable: {
        enabled: true,
        visible: true,
        brushes: {
          green: { key: 'g', color: '#15781B', opacity: 1, lineWidth: 10 },
          red: { key: 'r', color: '#882020', opacity: 1, lineWidth: 10 },
          blue: { key: 'b', color: '#003088', opacity: 1, lineWidth: 10 },
          yellow: { key: 'y', color: '#e68f00', opacity: 1, lineWidth: 10 },
          gray: { key: 'gray', color: '#8d8d8d', opacity: 0.7, lineWidth: 6 },
        },
        autoShapes: [
          ...hintSquares.map((square) => ({ orig: square as Key, brush: 'green' })),
          ...(successSquare
            ? [
                {
                  orig: successSquare as Key,
                  brush: '',
                  customSvg: { html: puzzleSuccessSvg },
                },
              ]
            : []),
        ],
      },
    })
  }, [fen, orientation, movableColor, lastMove, hintSquares, successSquare, viewOnly, onMove, mini])

  return (
    <div className={mini ? 'board-wrap mini' : 'board-wrap'}>
      <div ref={ref} className="cg-wrap" />
      <svg className="board-arrows" viewBox="0 0 8 8" aria-hidden="true">
        {overlayArrows.map((move) => {
          const brush = ARROW_BRUSHES[move.brush]
          return (
            <path
              key={`${move.from}-${move.to}-${move.brush}`}
              d={arrowPath(move.from, move.to, orientation, brush.width)}
              fill={brush.color}
              opacity={brush.opacity}
            />
          )
        })}
      </svg>
    </div>
  )
}
