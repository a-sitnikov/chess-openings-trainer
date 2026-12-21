import { useState } from 'react'
import { Badge, Card, Group, Text } from '@mantine/core'
import { SansLine } from 'src/ui/SansLine'
import type { RepertoireImportDiff } from 'src/utils/import/diff'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  diff: RepertoireImportDiff
}

export function ImportRepertoireCard({ repertoire, cards, diff }: IProps) {
  const [now] = useState(() => Date.now())
  const cardList = Object.values(cards)

  return (
    <Card withBorder padding="md">
      <Group gap="xs" align="center">
        {diff.isNew && <Badge>new</Badge>}
        <Text fw={700}>
          {repertoire.name}, {repertoire.color}
        </Text>
      </Group>
      <SansLine className="sans-line-sm" sans={repertoire.startSans} />
      <Text c="dimmed" size="sm">
        due {cardList.filter((card) => card.dueAt <= now).length} · new{' '}
        {cardList.filter((card) => card.rank === 0).length}
      </Text>
      {!diff.isNew && (
        <Text c="dimmed" size="sm">
          edited: {diff.edited}, new: {diff.added}
        </Text>
      )}
    </Card>
  )
}
