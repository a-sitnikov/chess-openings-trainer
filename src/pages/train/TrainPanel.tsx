import { Stack, Text } from '@mantine/core'
import { MoveLine } from 'src/ui/MoveLine'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import { TrainActions } from './TrainActions'
import { TrainTitle } from './TrainTitle'

interface IProps {
  repertoire: RepertoireMeta
  framed: boolean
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
  framed,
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
  const body = (
    <>
      {framed ? <TrainTitle name={repertoire.name} /> : null}
      {framed ? <MoveLine sans={[...repertoire.startSans, ...sans]} /> : null}
      <Text fw={700} c={message === "That's not the move!" ? 'red' : undefined}>
        {message}
      </Text>
      <Text c="dimmed" size="sm">
        due left {dueLeft} · misses {misses}
      </Text>
    </>
  )
  const actions = (
    <TrainActions
      lineComplete={lineComplete}
      onHint={onHint}
      onSolve={onSolve}
      onNextCard={onNextCard}
      onEdit={onEdit}
    />
  )

  if (!framed) {
    return (
      <Stack className="train-body" gap="sm">
        {body}
        {actions}
      </Stack>
    )
  }

  return <SidePanel actions={actions}>{body}</SidePanel>
}
