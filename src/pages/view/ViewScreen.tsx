import { useState } from 'react'
import { Center, Loader, Paper, Stack, Text } from '@mantine/core'
import { VirtuosoGrid } from 'react-virtuoso'
import { listUserPositions } from '../../utils/repertoire/tree'
import type { RepertoireMeta } from '../../utils/repertoire/types'
import { useRepertoireTree } from '../../utils/repertoire/useRepertoireTree'
import type { SrsCard } from '../../utils/srs/schedule'
import { PositionCard } from './PositionCard'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
}

export function ViewScreen({
  repertoire,
  cards,
}: IProps) {
  const { tree, loading } = useRepertoireTree(repertoire.id)
  const [now] = useState(() => Date.now())

  if (loading || !tree) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  const loaded = tree
  const positions = listUserPositions(loaded)

  if (positions.length === 0) {
    return (
      <Paper p="md" withBorder>
        <Text c="dimmed">No saved positions yet.</Text>
      </Paper>
    )
  }

  function itemContent(_index: number, key: string) {
    return <PositionCard positionKey={key} repertoire={loaded} cards={cards} now={now} />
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
