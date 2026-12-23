import { SansLine } from 'src/ui/SansLine'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import { chainMovesOnLine } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { BestMoves } from './BestMoves'
import { EditActions } from './EditActions'
import { EditBoard } from './EditBoard'
import { EditTitle } from './EditTitle'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  chain: Chain | null
  hoverSan: string | null
  onChainChange: (chain: Chain) => void
  onHoverSan: (san: string | null) => void
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditSessionDesktop({
  repertoire,
  cards,
  chains,
  setChains,
  chain,
  hoverSan,
  onChainChange,
  onHoverSan,
  onSave,
}: IProps) {
  const sans = useContextBoardStore((state) => state.sans)

  return (
    <div className="layout edit-layout">
      <EditBoard repertoire={repertoire} chain={chain} hoverSan={hoverSan} />
      <SidePanel
        actionsGap="xs"
        actions={
          <EditActions
            repertoire={repertoire}
            cards={cards}
            chains={chains}
            setChains={setChains}
            chain={chain}
            onChainChange={onChainChange}
            onSave={onSave}
          />
        }
      >
        <EditTitle repertoire={repertoire} cards={cards} onSave={onSave} />
        <SansLine
          className="edit-line"
          multiline
          sans={[...repertoire.startSans, ...(chainMovesOnLine(chain, sans) ?? sans)]}
          startCount={repertoire.startSans.length}
          playedCount={repertoire.startSans.length + sans.length}
        />
        <BestMoves chain={chain} chains={chains} onHoverSan={onHoverSan} />
      </SidePanel>
    </div>
  )
}
