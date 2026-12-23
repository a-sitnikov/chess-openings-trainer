import { Text } from '@mantine/core'
import { useContextTrainerStore } from 'src/utils/trainer/useContextTrainerStore'
import type { TrainerStatus } from 'src/utils/trainer/createTrainerStore'

const MESSAGE_BY_STATUS: Record<TrainerStatus, string> = {
  waiting: '',
  yourMove: 'Your move',
  correct: 'Best move! Keep going…',
  wrong: "That's not the move!",
  hint: 'Hint',
  solve: 'Solve',
  complete: 'Line complete',
  empty: 'No due cards',
}

export function TrainMessage() {
  const status = useContextTrainerStore((state) => state.status)

  return (
    <Text fw={700} c={status === 'wrong' ? 'red' : undefined}>
      {MESSAGE_BY_STATUS[status]}
    </Text>
  )
}
