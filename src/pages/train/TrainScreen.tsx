import { Center, Loader } from '@mantine/core'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import type { SrsCard } from 'src/utils/srs/schedule'
import type { TrainerStats } from 'src/utils/storage/local'
import { TrainSession } from './TrainSession'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  stats: TrainerStats
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
  onEdit: (sans: string[]) => void
  initialSans?: string[]
}

export function TrainScreen({
  repertoire,
  cards,
  stats,
  onSave,
  onEdit,
  initialSans = [],
}: IProps) {
  const { chains, loading } = useChains(repertoire.id)

  if (loading || !chains) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  return (
    <TrainSession
      repertoire={repertoire}
      cards={cards}
      stats={stats}
      chains={chains}
      onSave={onSave}
      onEdit={onEdit}
      initialSans={initialSans}
    />
  )
}
