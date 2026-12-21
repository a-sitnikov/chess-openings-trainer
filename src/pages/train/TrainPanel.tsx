import { Button, Group, Text } from '@mantine/core'
import { MoveLine } from 'src/ui/MoveLine'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import type { RepertoireMeta } from 'src/utils/repertoire/types'

interface IProps {
  repertoire: RepertoireMeta
  message: string
  lineComplete: boolean
  dueLeft: number
  misses: number
  onHint: () => void
  onSolve: () => void
  onNextCard: () => void
  onEdit: () => void
}

export function TrainPanel({
  repertoire,
  message,
  lineComplete,
  dueLeft,
  misses,
  onHint,
  onSolve,
  onNextCard,
  onEdit,
}: IProps) {
  const sans = useContextBoardStore((state) => state.sans)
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
        due left {dueLeft} · misses {misses}
      </Text>
    </SidePanel>
  )
}
