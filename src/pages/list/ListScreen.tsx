import { useState, type ChangeEvent } from 'react'
import {
  Button,
  Group,
  Paper,
  Select,
  Stack,
  TextInput,
} from '@mantine/core'
import type { PageScreen } from '../../utils/nav/routes'
import type { RepertoireMeta } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'
import { DeleteModal } from './DeleteModal'
import { RepertoireCard } from './RepertoireCard'

interface IProps {
  repertoires: RepertoireMeta[]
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
}

export function ListScreen(props: IProps) {
  const [pendingDelete, setPendingDelete] = useState<RepertoireMeta | null>(null)

  function nameHandle(event: ChangeEvent<HTMLInputElement>) {
    props.onName(event.currentTarget.value)
  }

  function colorHandle(value: string | null) {
    if (value === 'white' || value === 'black') props.onColor(value)
  }

  function startHandle(event: ChangeEvent<HTMLInputElement>) {
    props.onStart(event.currentTarget.value)
  }

  function deleteHandle(repertoire: RepertoireMeta) {
    setPendingDelete(repertoire)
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
        {props.repertoires.map((repertoire) => (
          <RepertoireCard
            key={repertoire.id}
            repertoire={repertoire}
            cards={props.cardsByRep[repertoire.id] ?? {}}
            onOpen={props.onOpen}
            onDelete={deleteHandle}
          />
        ))}
      </Stack>
      <DeleteModal
        repertoire={pendingDelete}
        onClose={closeHandle}
        onConfirm={confirmDeleteHandle}
      />
    </Stack>
  )
}
