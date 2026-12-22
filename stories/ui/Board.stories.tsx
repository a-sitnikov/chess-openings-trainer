import type { ReactNode } from 'react'
import preview from '../preview'
import { Board } from 'src/ui/Board'
import {
  applySans,
  arrowsForSans,
  lastMoveSquares,
} from 'src/utils/chess/position'
import { PlayableBoard } from './PlayableBoard'

function withMiniWidth(Story: () => ReactNode) {
  return (
    <div style={{ width: 220 }}>
      <Story />
    </div>
  )
}

const START_FEN = applySans([]).fen()
const OPENING_SANS = ['e4', 'e5']
const OPENING_FEN = applySans(OPENING_SANS).fen()

const meta = preview.meta({
  title: 'UI/Board',
  component: Board,
  tags: ['autodocs'],
  args: {
    fen: START_FEN,
    orientation: 'white',
  },
})

export const Playable = meta.story({
  args: {
    movableColor: 'both',
  },
  render: (args) => <PlayableBoard orientation={args.orientation} />,
})

export const BlackOrientation = meta.story({
  args: {
    orientation: 'black',
    viewOnly: true,
  },
})

export const LastMove = meta.story({
  args: {
    fen: OPENING_FEN,
    lastMove: lastMoveSquares(OPENING_SANS),
    viewOnly: true,
  },
})

export const HintSquares = meta.story({
  args: {
    hintSquares: ['e2', 'g1'],
    viewOnly: true,
  },
})

export const Arrows = meta.story({
  args: {
    arrows: arrowsForSans(START_FEN, ['e4', 'd4']),
    viewOnly: true,
  },
})

export const GrayArrows = meta.story({
  args: {
    arrows: arrowsForSans(START_FEN, ['e4']),
    arrowBrush: 'gray',
    viewOnly: true,
  },
})

export const SolveMoves = meta.story({
  args: {
    fen: OPENING_FEN,
    lastMove: lastMoveSquares(OPENING_SANS),
    solveMoves: arrowsForSans(OPENING_FEN, ['Nf3', 'Nc3']),
    viewOnly: true,
  },
})

export const SuccessSquare = meta.story({
  args: {
    fen: OPENING_FEN,
    lastMove: lastMoveSquares(OPENING_SANS),
    successSquare: 'e5',
    viewOnly: true,
  },
})

export const MiniViewOnly = meta.story({
  args: {
    fen: OPENING_FEN,
    lastMove: lastMoveSquares(OPENING_SANS),
    viewOnly: true,
    mini: true,
  },
  decorators: [withMiniWidth],
})
