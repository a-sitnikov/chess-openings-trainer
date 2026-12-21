import { Text } from '@mantine/core'
import type { TrainProgressExport } from 'src/utils/export/payload'

interface IProps {
  trainProgress: TrainProgressExport
}

export function ImportTrainProgressInfo({ trainProgress }: IProps) {
  return (
    <Text c="dimmed" size="sm">
      cards{' '}
      {Object.values(trainProgress.cards).reduce(
        (sum, cards) => sum + Object.keys(cards).length,
        0,
      )}{' '}
      · repertoires {Object.keys(trainProgress.cards).length} · misses {trainProgress.stats.misses} ·
      failed retries {trainProgress.stats.failedRetries} · solves {trainProgress.stats.solves} · hints{' '}
      {trainProgress.stats.hints}
    </Text>
  )
}
