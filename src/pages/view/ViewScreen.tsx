import { useState } from 'react'
import { Badge, Card, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core'
import { Board } from '../../ui/Board'
import { MoveLine } from '../../ui/MoveLine'
import { arrowsForSans, lastMoveSquares } from '../../utils/chess/position'
import {
  acceptedMoves,
  findPath,
  listUserPositions,
  startFen,
} from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'

export function ViewScreen({
  repertoire,
  cards,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
}) {
  const positions = listUserPositions(repertoire)
  const [now] = useState(() => Date.now())

  if (positions.length === 0) {
    return (
      <Paper p="md" withBorder>
        <Text c="dimmed">No saved positions yet.</Text>
      </Paper>
    )
  }

  return (
    <Stack>
      <Text c="dimmed">
        {repertoire.name} · {positions.length} positions
      </Text>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 3, lg: 4 }} spacing="md">
        {positions.map((key) => {
          const node = repertoire.nodes[key]
          const card = cards[key]
          const path = findPath(repertoire, key) ?? []
          const lineSans = [...repertoire.startSans, ...path]
          const due = !card || card.dueAt <= now
          return (
            <Card key={key} withBorder padding="sm">
              <Stack gap="xs">
                <Board
                  fen={node?.fen ?? startFen(repertoire)}
                  orientation={repertoire.color}
                  viewOnly
                  mini
                  lastMove={lastMoveSquares(lineSans)}
                  arrows={arrowsForSans(node?.fen ?? startFen(repertoire), acceptedMoves(repertoire, key))}
                />
                {lineSans.length > 0 ? (
                  <MoveLine sans={lineSans} lastCount={6} />
                ) : (
                  <Text c="dimmed" size="sm">
                    Start
                  </Text>
                )}
                <Group gap={6}>
                  {acceptedMoves(repertoire, key).map((san) => (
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
        })}
      </SimpleGrid>
    </Stack>
  )
}
