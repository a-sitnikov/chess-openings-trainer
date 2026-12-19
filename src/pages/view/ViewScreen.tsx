import { useState } from 'react'
import { Paper, Stack, Text } from '@mantine/core'
import { VirtuosoGrid } from 'react-virtuoso'
import { listUserPositions } from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'
import { PositionCard } from './PositionCard'

interface IProps {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
}

export function ViewScreen({
  repertoire,
  cards,
}: IProps) {
  const positions = listUserPositions(repertoire)
  const [now] = useState(() => Date.now())

  if (positions.length === 0) {
    return (
      <Paper p="md" withBorder>
        <Text c="dimmed">No saved positions yet.</Text>
      </Paper>
    )
  }

  function itemContent(_index: number, key: string) {
    return <PositionCard positionKey={key} repertoire={repertoire} cards={cards} now={now} />
  }

  function itemKey(_index: number, key: string) {
    return key
  }

  return (
    <Stack>
      <Text c="dimmed">
        {repertoire.name} · {positions.length} positions
      </Text>
      <VirtuosoGrid
        useWindowScroll
        data={positions}
        initialItemCount={Math.min(8, positions.length)}
        overscan={8}
        listClassName="view-grid"
        itemClassName="view-grid-item"
        computeItemKey={itemKey}
        itemContent={itemContent}
      />
    </Stack>
  )
}
