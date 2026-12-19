import { useState, type ChangeEvent } from 'react'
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

  function nameHandle(event: ChangeEvent<HTMLInputElement>) {
    props.onName(event.currentTarget.value)
  }

  function colorHandle(value: string | null) {
    if (value === 'white' || value === 'black') props.onColor(value)
  }

  function startHandle(event: ChangeEvent<HTMLInputElement>) {
    props.onStart(event.currentTarget.value)
  }

  function closeHandle() {
    setPendingDelete(null)
  }

  function confirmDeleteHandle() {
    if (!pendingDelete) return
    props.onDelete(pendingDelete.id)
    setPendingDelete(null)
  }

  return (
    <Stack>
      <Paper p="md" withBorder>
        <Group align="flex-end" wrap="wrap">
          <TextInput
            label="Name"
            value={props.name}
            onChange={nameHandle}
          />
          <Select
            label="Color"
            value={props.color}
            onChange={colorHandle}
            data={[
              { value: 'white', label: 'White' },
              { value: 'black', label: 'Black' },
            ]}
            allowDeselect={false}
          />
          <TextInput
            label="Start moves"
            value={props.startText}
            onChange={startHandle}
          />
          <Button onClick={props.onCreate}>Create repertoire</Button>
        </Group>
      </Paper>
      <Stack gap="sm">
        {props.repertoires.map((repertoire) => {
          const cards = Object.values(props.cardsByRep[repertoire.id] ?? {})
          const due = cards.filter((card) => card.dueAt <= Date.now()).length
          const fresh = cards.filter((card) => card.rank === 0).length

          function editHandle() {
            props.onOpen(repertoire.id, 'edit')
          }

          function viewHandle() {
            props.onOpen(repertoire.id, 'view')
          }

          function trainHandle() {
            props.onOpen(repertoire.id, 'train')
          }

          function deleteHandle() {
            setPendingDelete(repertoire)
          }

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
        })}
      </Stack>
      <Modal
        opened={pendingDelete !== null}
        onClose={closeHandle}
        title="Delete repertoire"
      >
        <Stack>
          <Text>Delete {pendingDelete?.name}?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={closeHandle}>
              Cancel
            </Button>
            <Button color="red" onClick={confirmDeleteHandle}>
              Delete repertoire
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
