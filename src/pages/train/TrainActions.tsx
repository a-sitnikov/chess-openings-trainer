import { Button, Group } from '@mantine/core'

interface IProps {
  lineComplete: boolean
  onHint: () => void
  onSolve: () => void
  onNextCard: () => void
  onEdit: () => void
}

export function TrainActions({
  lineComplete,
  onHint,
  onSolve,
  onNextCard,
  onEdit,
}: IProps) {
  return (
    <Group className="train-actions" gap="xs" w="100%">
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
      <Button variant="default" ml="auto" aria-label="Edit" onClick={onEdit}>
        <span className="train-edit-pen" aria-hidden="true">
          ✐
        </span>
      </Button>
    </Group>
  )
}
