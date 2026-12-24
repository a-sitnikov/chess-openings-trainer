import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import {
  chainMoves,
  chainMovesOnLine,
  pickChainForLine,
} from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { useIsMobile } from 'src/utils/hooks/useIsMobile'
import { EditSessionDesktop } from './EditSessionDesktop'
import { EditSessionMobile } from './EditSessionMobile'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  initialChain: Chain | null
  initialPly?: number
  initialSans?: string[]
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditSession({
  repertoire,
  cards,
  chains,
  setChains,
  initialChain,
  initialPly,
  initialSans,
  onSave,
}: IProps) {
  const store = useCreateBoardStore({
    startSans: repertoire.startSans,
    line: initialSans ?? (initialChain ? chainMoves(initialChain.sans) : []),
    ply: initialPly,
  })
  const [chain, setChain] = useState(initialChain)
  const [hoverSan, setHoverSan] = useState<string | null>(null)
  const { sans, line } = useStore(
    store,
    useShallow((state) => ({
      sans: state.sans,
      line: state.line,
    })),
  )
  const isMobile = useIsMobile()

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
      {isMobile ? (
        <EditSessionMobile
          repertoire={repertoire}
          cards={cards}
          chains={chains}
          setChains={setChains}
          chain={chain}
          hoverSan={hoverSan}
          onChainChange={setChain}
          onHoverSan={setHoverSan}
          onSave={onSave}
        />
      ) : (
        <EditSessionDesktop
          repertoire={repertoire}
          cards={cards}
          chains={chains}
          setChains={setChains}
          chain={chain}
          hoverSan={hoverSan}
          onChainChange={setChain}
          onHoverSan={setHoverSan}
          onSave={onSave}
        />
      )}
    </BoardStoreProvider>
  )
}
