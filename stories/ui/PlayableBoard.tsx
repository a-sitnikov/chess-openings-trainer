import { useState } from 'react'
import { Board } from 'src/ui/Board'
import {
  applySans,
  lastMoveSquares,
  type Color,
} from 'src/utils/chess/position'

interface IProps {
  orientation: Color
}

export function PlayableBoard({ orientation }: IProps) {
  const [sans, setSans] = useState<string[]>([])

  function moveHandle(san: string) {
    setSans((current) => [...current, san])
  }

  return (
    <Board
      fen={applySans(sans).fen()}
      orientation={orientation}
      movableColor="both"
      lastMove={lastMoveSquares(sans)}
      onMove={moveHandle}
    />
  )
}
