import { Badge, Card, Group, Stack, Text } from '@mantine/core'
import { Board } from '../../ui/Board'
import { MoveLine } from '../../ui/MoveLine'
import { arrowsForSans, lastMoveSquares } from '../../utils/chess/position'
import { acceptedMoves, findPath, startFen } from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'

interface IProps {
  positionKey: string
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  now: number
}

export function PositionCard({
  positionKey,
  repertoire,
  cards,
  now,
}: IProps) {
  const node = repertoire.nodes[positionKey]
  const card = cards[positionKey]
  const path = findPath(repertoire, positionKey) ?? []
  const lineSans = [...repertoire.startSans, ...path]
  const due = !card || card.dueAt <= now
  const fen = node?.fen ?? startFen(repertoire)

  return (
    <Card className="view-position-card" withBorder padding="sm">
      <Stack gap="xs">
        <Board
          fen={fen}
          orientation={repertoire.color}
          viewOnly
          mini
          lastMove={lastMoveSquares(lineSans)}
          arrows={arrowsForSans(fen, acceptedMoves(repertoire, positionKey))}
        />
        {lineSans.length > 0 ? (
          <MoveLine sans={lineSans} lastCount={6} />
        ) : (
          <Text c="dimmed" size="sm">
            Start
          </Text>
        )}
        <Group gap={6}>
          {acceptedMoves(repertoire, positionKey).map((san) => (
            <Badge
              key={san}
              className="accepted-move"
              variant="default"
              size="lg"
              radius="xl"
              tt="none"
              fw={500}
            >
              {san}
            </Badge>
          ))}
        </Group>
        <Text c="dimmed" size="sm">
          rank {card?.rank ?? 0} · ease {card?.ease ?? 2.5} · reps {card?.reps ?? 0} · lapses{' '}
          {card?.lapses ?? 0} · {due ? 'due' : 'later'}
        </Text>
      </Stack>
    </Card>
  )
}
