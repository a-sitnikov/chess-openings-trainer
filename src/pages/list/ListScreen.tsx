import { useState } from 'react'
import {
  Button,
  Card,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import type { PageScreen } from '../../utils/nav/routes'
import type { Repertoire } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'

export function ListScreen(props: {
  repertoires: Repertoire[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  name: string
  color: 'white' | 'black'
  startText: string
  onName: (value: string) => void
  onColor: (value: 'white' | 'black') => void
  onStart: (value: string) => void
  onCreate: () => void
  onOpen: (id: string, screen: PageScreen) => void
  onDelete: (id: string) => void
}) {
  const [pendingDelete, setPendingDelete] = useState<Repertoire | null>(null)

  return (
    <Stack>
      <Paper p="md" withBorder>
        <Group align="flex-end" wrap="wrap">
          <TextInput
            label="Name"
            value={props.name}
            onChange={(event) => props.onName(event.target.value)}
          />
          <Select
            label="Color"
            value={props.color}
            onChange={(value) => {
              if (value === 'white' || value === 'black') props.onColor(value)
            }}
            data={[
              { value: 'white', label: 'White' },
              { value: 'black', label: 'Black' },
            ]}
            allowDeselect={false}
          />
          <TextInput
            label="Start moves"
            value={props.startText}
            onChange={(event) => props.onStart(event.target.value)}
          />
          <Button onClick={props.onCreate}>Create repertoire</Button>
        </Group>
      </Paper>
      <Stack gap="sm">
        {props.repertoires.map((repertoire) => {
          const cards = Object.values(props.cardsByRep[repertoire.id] ?? {})
          const due = cards.filter((card) => card.dueAt <= Date.now()).length
          const fresh = cards.filter((card) => card.rank === 0).length
          return (
            <Card key={repertoire.id} withBorder padding="md">
              <Group justify="space-between" align="center" wrap="wrap">
                <div>
                  <Text fw={700}>{repertoire.name}</Text>
                  <Text c="dimmed" size="sm">
                    {repertoire.color} · due {due} · new {fresh}
                  </Text>
                </div>
                <Group gap="xs">
                  <Button variant="default" onClick={() => props.onOpen(repertoire.id, 'edit')}>
                    Edit
                  </Button>
                  <Button variant="default" onClick={() => props.onOpen(repertoire.id, 'view')}>
                    View
                  </Button>
                  <Button onClick={() => props.onOpen(repertoire.id, 'train')}>Train</Button>
                  <Button color="red" onClick={() => setPendingDelete(repertoire)}>
                    Delete
                  </Button>
                </Group>
              </Group>
            </Card>
          )
        })}
      </Stack>
      <Modal
        opened={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete repertoire"
      >
        <Stack>
          <Text>Delete {pendingDelete?.name}?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={() => {
                if (!pendingDelete) return
                props.onDelete(pendingDelete.id)
                setPendingDelete(null)
              }}
            >
              Delete repertoire
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
