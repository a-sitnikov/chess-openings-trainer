import { Card, Stack, Text } from '@mantine/core'
import { Board } from '../../ui/Board'
import { MoveLine } from '../../ui/MoveLine'
import { lastMoveSquares } from '../../utils/chess/position'
import { chainMoves } from '../../utils/repertoire/chains'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'

interface IProps {
  chain: Chain
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  now: number
}

export function ChainCard({
  chain,
  repertoire,
  cards,
  now,
}: IProps) {
  const card = cards[chain.id]
  const lineSans = [...repertoire.startSans, ...chainMoves(chain.sans)]
  const due = !card || card.dueAt <= now

  return (
    <Card className="view-position-card" withBorder padding="sm">
      <Stack gap="xs">
        <Board
          fen={chain.lastFen}
          orientation={repertoire.color}
          viewOnly
          mini
          lastMove={lastMoveSquares(lineSans)}
        />
        <MoveLine sans={lineSans} lastCount={6} />
        <Text c="dimmed" size="sm">
          rank {card?.rank ?? 0} · ease {card?.ease ?? 2.5} · reps {card?.reps ?? 0} · lapses{' '}
          {card?.lapses ?? 0} · {due ? 'due' : 'later'}
        </Text>
      </Stack>
    </Card>
  )
}
