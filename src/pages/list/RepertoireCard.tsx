import { useState } from 'react'
import { Button, Card, Group, Text } from '@mantine/core'
import type { PageScreen } from 'src/utils/nav/routes'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  onOpen: (id: string, screen: PageScreen) => void
  onDelete: (repertoire: RepertoireMeta) => void
}

export function RepertoireCard({
  repertoire,
  cards,
  onOpen,
  onDelete,
}: IProps) {
  const [now] = useState(() => Date.now())
  const cardList = Object.values(cards)
  const due = cardList.filter((card) => card.dueAt <= now).length
  const fresh = cardList.filter((card) => card.rank === 0).length

  function editHandle() {
    onOpen(repertoire.id, 'edit')
  }

  function viewHandle() {
    onOpen(repertoire.id, 'view')
  }

  function trainHandle() {
    onOpen(repertoire.id, 'train')
  }

  function deleteHandle() {
    onDelete(repertoire)
  }

  return (
    <Card withBorder padding="md">
      <Group justify="space-between" align="center" wrap="wrap">
        <div>
          <Text fw={700}>{repertoire.name}</Text>
          <Text c="dimmed" size="sm">
            {repertoire.color} · due {due} · new {fresh}
          </Text>
        </div>
        <Group gap="xs">
          <Button variant="default" onClick={editHandle}>
            Edit
          </Button>
          <Button variant="default" onClick={viewHandle}>
            View
          </Button>
          <Button onClick={trainHandle}>Train</Button>
          <Button color="red" onClick={deleteHandle}>
            Delete
          </Button>
        </Group>
      </Group>
    </Card>
  )
}
