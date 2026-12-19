import { useEffect, useRef } from 'react'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Key } from '@lichess-org/chessground/types'
import type { Color } from '../utils/chess/position'
import { glyphToSvg } from '@lichess-org/chessground/glyph'
import { legalDests, sanFromSquares, sideToMove } from '../utils/chess/position'

const puzzleSuccessSvg = glyphToSvg(1)['✓']!(0)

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
          gray: { key: 'gray', color: '#9a9a9a', opacity: 0.9, lineWidth: 10 },
        },
        autoShapes: [
          ...hintSquares.map((square) => ({ orig: square as Key, brush: 'green' })),
          ...solveMoves.map((move) => ({
            orig: move.from as Key,
            dest: move.to as Key,
            brush: 'paleGreen',
          })),
          ...arrows.map((move) => ({
            orig: move.from as Key,
            dest: move.to as Key,
            brush: arrowBrush,
          })),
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
  }, [fen, orientation, movableColor, lastMove, hintSquares, solveMoves, arrows, arrowBrush, successSquare, viewOnly, onMove, mini])

  return (
    <div className={mini ? 'board-wrap mini' : 'board-wrap'}>
      <div ref={ref} className="cg-wrap" />
    </div>
  )
}
