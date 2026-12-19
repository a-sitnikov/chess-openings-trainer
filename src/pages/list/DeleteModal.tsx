import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import type { RepertoireMeta } from '../../utils/repertoire/types'

interface IProps {
  repertoire: RepertoireMeta | null
  onClose: () => void
  onConfirm: () => void
}

export function DeleteModal({
  repertoire,
  onClose,
  onConfirm,
}: IProps) {
  return (
    <Modal
      opened={repertoire !== null}
      onClose={onClose}
      title="Delete repertoire"
    >
      <Stack>
        <Text>Delete {repertoire?.name}?</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button color="red" onClick={onConfirm}>
            Delete repertoire
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
