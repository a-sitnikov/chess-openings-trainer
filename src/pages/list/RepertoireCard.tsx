import { useState } from 'react'
import { Button, Card, Group, Text } from '@mantine/core'
import { DeleteButton } from 'src/ui/DeleteButton'
import { SansLine } from 'src/ui/SansLine'
import type { PageScreen } from 'src/utils/nav/routes'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  onOpen: (id: string, screen: PageScreen) => void
  onDelete: () => void
}

export function RepertoireCard({
  repertoire,
  cards,
  onOpen,
  onDelete,
}: IProps) {
  const [now] = useState(() => Date.now())
  const cardList = Object.values(cards)

  return (
    <Card withBorder padding="md">
      <Group justify="space-between" align="center" wrap="wrap" className="list-card">
        <div className="list-card-info">
          <Text fw={700} className="list-repertoire-title">
            <span className="list-repertoire-name">{repertoire.name}</span>
            <span className="list-repertoire-color">, {repertoire.color}</span>
          </Text>
          <SansLine className="sans-line-sm" sans={repertoire.startSans} />
          <Text c="dimmed" size="sm">
            total {repertoire.total} · due {cardList.filter((card) => card.dueAt <= now).length} · new{' '}
            {cardList.filter((card) => card.rank === 0).length}
          </Text>
        </div>
        <Group gap="xs" wrap="nowrap" className="list-actions">
          <Button variant="default" onClick={() => onOpen(repertoire.id, 'edit')}>
            Edit
          </Button>
          <Button variant="default" onClick={() => onOpen(repertoire.id, 'view')}>
            View
          </Button>
          <Button className="list-train" onClick={() => onOpen(repertoire.id, 'train')}>
            Train
          </Button>
          <DeleteButton
            label={`Delete ${repertoire.name}`}
            title="Delete repertoire"
            message={`Delete ${repertoire.name}?`}
            confirmLabel="Delete repertoire"
            onConfirm={onDelete}
          />
        </Group>
      </Group>
    </Card>
  )
}
