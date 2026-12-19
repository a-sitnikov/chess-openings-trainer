import { Button, Group, Text } from '@mantine/core'
import { MoveLine } from '../../ui/MoveLine'
import { SidePanel } from '../../ui/SidePanel'
import type { Repertoire } from '../../utils/repertoire/types'

interface IProps {
  repertoire: Repertoire
  sans: string[]
  message: string
  lineComplete: boolean
  rank: number
  dueLeft: number
  misses: number
  onHint: () => void
  onSolve: () => void
  onNextCard: () => void
  onEdit: () => void
}

export function TrainPanel({
  repertoire,
  sans,
  message,
  lineComplete,
  rank,
  dueLeft,
  misses,
  onHint,
  onSolve,
  onNextCard,
  onEdit,
}: IProps) {
  return (
    <SidePanel
      actionsJustify="space-between"
      actions={
        <>
          <Group gap="xs">
            <Button
              variant="default"
              disabled={lineComplete}
              onClick={onHint}
            >
              Hint
            </Button>
            <Button
              variant="default"
              disabled={lineComplete}
              onClick={onSolve}
            >
              Solve
            </Button>
            <Button onClick={onNextCard}>
              Next card
            </Button>
          </Group>
          <Button variant="default" ml="auto" onClick={onEdit}>
            Edit
          </Button>
        </>
      }
    >
      <Text fw={700}>{repertoire.name}</Text>
      <MoveLine sans={[...repertoire.startSans, ...sans]} />
      <Text fw={700} c={message === 'Wrong move' ? 'red' : undefined}>
        {message}
      </Text>
      <Text c="dimmed" size="sm">
        Rank {rank} · due left {dueLeft} · misses {misses}
      </Text>
    </SidePanel>
  )
}
