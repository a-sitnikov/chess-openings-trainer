import { Text } from '@mantine/core'
import { useContextTrainerStore } from 'src/utils/trainer/useContextTrainerStore'

interface IProps {
  misses: number
}

export function TrainStats({ misses }: IProps) {
  const dueLeft = useContextTrainerStore((state) => state.dueLeft)

  return (
    <Text c="dimmed" size="sm">
      due left {dueLeft} · misses {misses}
    </Text>
  )
}
