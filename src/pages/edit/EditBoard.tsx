import { useShallow } from 'zustand/react/shallow'
import { Board } from 'src/ui/Board'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import { arrowsForSans } from 'src/utils/chess/position'
import { currentChainMove } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'

interface IProps {
  repertoire: RepertoireMeta
  chain: Chain | null
  hoverSan: string | null
}

export function EditBoard({ repertoire, chain, hoverSan }: IProps) {
  const { sans, fen, lastMove, playSan } = useContextBoardStore(
    useShallow((state) => ({
      sans: state.sans,
      fen: state.fen,
      lastMove: state.lastMove,
      playSan: state.playSan,
    })),
  )
  const currentMove = currentChainMove(chain, sans)
  const repertoireArrows = currentMove ? arrowsForSans(fen, [currentMove]) : []

  return (
    <Board
      fen={fen}
      orientation={repertoire.color}
      movableColor="both"
      lastMove={lastMove}
      arrows={[
        ...repertoireArrows,
        ...(hoverSan ? arrowsForSans(fen, [hoverSan]) : []).filter(
          (arrow) =>
            !repertoireArrows.some(
              (saved) => saved.from === arrow.from && saved.to === arrow.to,
            ),
        ),
      ]}
      arrowBrush="gray"
      onMove={playSan}
    />
  )
}
