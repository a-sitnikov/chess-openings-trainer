import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import { arrowsForSans } from 'src/utils/chess/position'
import {
  chainMoves,
  chainMovesOnLine,
  currentChainMove,
  pickChainForLine,
} from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { useMediaQuery } from 'src/utils/hooks/useMediaQuery'
import { EditPanel } from './EditPanel'
import { EditTitle } from './EditTitle'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  initialChain: Chain | null
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditSession({
  repertoire,
  cards,
  chains,
  setChains,
  initialChain,
  onSave,
}: IProps) {
  const store = useCreateBoardStore({
    startSans: repertoire.startSans,
    line: initialChain ? chainMoves(initialChain.sans) : [],
  })
  const [chain, setChain] = useState(initialChain)
  const [hoverSan, setHoverSan] = useState<string | null>(null)
  const { sans, fen, lastMove, playSan, line } = useStore(
    store,
    useShallow((state) => ({
      sans: state.sans,
      fen: state.fen,
      lastMove: state.lastMove,
      playSan: state.playSan,
      line: state.line,
    })),
  )
  const currentMove = currentChainMove(chain, sans)
  const repertoireArrows = currentMove ? arrowsForSans(fen, [currentMove]) : []
  const stacked = useMediaQuery('(max-width: 860px)')

  useEffect(
    () =>
      store.subscribe((state) => {
        setHoverSan(null)
        setChain((current) => pickChainForLine(chains, current, state.sans))
      }),
    [store, chains],
  )

  useEffect(() => {
    const nextLine = chainMovesOnLine(chain, sans)
    if (!nextLine) return
    if (line.length === nextLine.length && line.every((san, index) => nextLine[index] === san)) {
      return
    }
    store.getState().showLine(nextLine, sans.length)
  }, [chain, line, sans, store])

  return (
    <BoardStoreProvider store={store}>
      <div className="layout edit-layout">
        {stacked ? <EditTitle repertoire={repertoire} cards={cards} onSave={onSave} /> : null}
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
        <EditPanel
          repertoire={repertoire}
          cards={cards}
          chains={chains}
          setChains={setChains}
          chain={chain}
          framed={!stacked}
          onChainChange={setChain}
          onHoverSan={setHoverSan}
          onSave={onSave}
        />
      </div>
    </BoardStoreProvider>
  )
}
