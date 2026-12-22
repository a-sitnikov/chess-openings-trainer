import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import { arrowsForSans } from 'src/utils/chess/position'
import { chainMoves, pickChainForLine } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { useMediaQuery } from 'src/utils/hooks/useMediaQuery'
import { EditPanel } from './EditPanel'
import { EditTitle } from './EditTitle'

function currentChainMove(chain: Chain | null, sans: string[]): string | undefined {
  if (!chain) return undefined
  const moves = chainMoves(chain.sans)
  if (sans.length >= moves.length) return undefined
  if (!sans.every((san, index) => moves[index] === san)) return undefined
  return moves[sans.length]
}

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
  const { sans, fen, lastMove, playSan } = useStore(store)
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
