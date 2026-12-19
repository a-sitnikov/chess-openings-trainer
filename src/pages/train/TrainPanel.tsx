import { Button, Group, Stack, Text } from '@mantine/core'
import { MoveLine } from '../../ui/MoveLine'
import { SidePanel } from '../../ui/SidePanel'
import type { RepertoireMeta } from '../../utils/repertoire/types'
import type { OpponentChoice } from '../../utils/trainer/session'

interface IProps {
  repertoire: RepertoireMeta
  sans: string[]
  message: string
  lineComplete: boolean
  dueLeft: number
  misses: number
  opponentChoices: OpponentChoice[]
  onHint: () => void
  onSolve: () => void
  onNextCard: () => void
  onEdit: () => void
}

function cardInfo(choice: OpponentChoice): string {
  return `rank ${choice.rank} · ease ${choice.ease} · reps ${choice.reps} · lapses ${choice.lapses} · ${choice.due ? 'due' : 'later'}`
}

export function TrainPanel({
  repertoire,
  sans,
  message,
  lineComplete,
  dueLeft,
  misses,
  opponentChoices,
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
      {opponentChoices.length > 0 ? (
        <Stack gap={4} data-testid="opponent-choices">
          <Text fw={700}>Repertoire's moves</Text>
          {opponentChoices.map((choice, index) => (
            <Text key={choice.san}>
              <span
                className="train-choice-san"
                style={index === 0 ? { fontWeight: 700 } : undefined}
              >
                {choice.san}
              </span>{' '}
              <span className="train-srs-info">{cardInfo(choice)}</span>
            </Text>
          ))}
        </Stack>
      ) : null}
      <Text fw={700} c={message === 'Wrong move' ? 'red' : undefined}>
        {message}
      </Text>
      <Text c="dimmed" size="sm">
        due left {dueLeft} · misses {misses}
      </Text>
    </SidePanel>
  )
}
