import { Button, Group, Modal, Stack, Text } from '@mantine/core'

interface IProps {
  providerName: string | null
  onClose: () => void
  onConfirm: () => void
}

export function CloudSyncDeleteModal({ providerName, onClose, onConfirm }: IProps) {
  return (
    <Modal opened={providerName !== null} onClose={onClose} title="Delete">
      <Stack>
        <Text>Disconnect {providerName}? The cloud file stays.</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button color="red" onClick={onConfirm}>
            Delete
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
