import { useShallow } from 'zustand/react/shallow'
import { Board } from 'src/ui/Board'
import type { Color } from 'src/utils/chess/position'
import { useContextTrainerStore } from 'src/utils/trainer/useContextTrainerStore'

interface IProps {
  orientation: Color
  busy: boolean
  onMove: (san: string) => void
}

export function TrainBoard({ orientation, busy, onMove }: IProps) {
  const {
    fen,
    lineComplete,
    lastMove,
    hintSquares,
    solveMoves,
    failSquare,
    chainSans,
    failedRetry,
  } = useContextTrainerStore(
    useShallow((state) => ({
      fen: state.fen,
      lineComplete: state.lineComplete,
      lastMove: state.lastMove,
      hintSquares: state.hintSquares,
      solveMoves: state.solveMoves,
      failSquare: state.failSquare,
      chainSans: state.chainSans,
      failedRetry: state.failedRetry,
    })),
  )

  return (
    <div className="train-board-slot">
      <Board
        fen={fen}
        orientation={orientation}
        movableColor={orientation}
        locked={busy || lineComplete}
        lastMove={lastMove ?? undefined}
        hintSquares={hintSquares}
        solveMoves={solveMoves}
        failSquare={failSquare ?? undefined}
        successSquare={
          lineComplete && chainSans.length > 0 ? lastMove?.[1] : undefined
        }
        successTone={failedRetry ? 'gray' : 'green'}
        viewOnly={lineComplete}
        onMove={onMove}
      />
    </div>
  )
}
