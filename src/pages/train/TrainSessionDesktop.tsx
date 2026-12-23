import { useShallow } from 'zustand/react/shallow'
import { MoveLine } from 'src/ui/MoveLine'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { useContextTrainerStore } from 'src/utils/trainer/useContextTrainerStore'
import { TrainActions } from './TrainActions'
import { TrainBoard } from './TrainBoard'
import { TrainMessage } from './TrainMessage'
import { TrainStats } from './TrainStats'
import { TrainTitle } from './TrainTitle'

interface IProps {
  repertoire: RepertoireMeta
  busy: boolean
  misses: number
  onMove: (san: string) => void
  onHint: () => void
  onSolve: () => void
  onNextCard: () => void
  onEdit: (sans: string[]) => void
}

export function TrainSessionDesktop({
  repertoire,
  busy,
  misses,
  onMove,
  onHint,
  onSolve,
  onNextCard,
  onEdit,
}: IProps) {
  const sans = useContextBoardStore((state) => state.sans)
  const { lineComplete, chainSans } = useContextTrainerStore(
    useShallow((state) => ({
      lineComplete: state.lineComplete,
      chainSans: state.chainSans,
    })),
  )

  return (
    <div className="layout train-layout">
      <TrainBoard orientation={repertoire.color} busy={busy} onMove={onMove} />
      <SidePanel
        actions={
          <TrainActions
            lineComplete={lineComplete}
            onHint={onHint}
            onSolve={onSolve}
            onNextCard={onNextCard}
            onEdit={() => onEdit(chainSans)}
          />
        }
      >
        <TrainTitle name={repertoire.name} />
        <MoveLine sans={[...repertoire.startSans, ...sans]} />
        <TrainMessage />
        <TrainStats misses={misses} />
      </SidePanel>
    </div>
  )
}
