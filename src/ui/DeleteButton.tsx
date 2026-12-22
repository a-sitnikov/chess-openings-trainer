import { useState, type ReactNode } from 'react'
import { ActionIcon, Button, Group, Modal, Stack, Text } from '@mantine/core'

interface IProps {
  label: string
  title: string
  message: ReactNode
  confirmLabel: string
  disabled?: boolean
  onConfirm: () => void
}

export function DeleteButton({
  label,
  title,
  message,
  confirmLabel,
  disabled = false,
  onConfirm,
}: IProps) {
  const [opened, setOpened] = useState(false)

  function openHandle() {
    setOpened(true)
  }

  function closeHandle() {
    setOpened(false)
  }

  function confirmHandle() {
    setOpened(false)
    onConfirm()
  }

  return (
    <>
      <ActionIcon
        color="red"
        variant="filled"
        size="input-sm"
        aria-label={label}
        disabled={disabled}
        onClick={openHandle}
      >
        ✕
      </ActionIcon>
      <Modal opened={opened} onClose={closeHandle} title={title}>
        <Stack>
          {typeof message === 'string' ? <Text>{message}</Text> : message}
          <Group justify="flex-end">
            <Button variant="default" onClick={closeHandle}>
              Cancel
            </Button>
            <Button color="red" onClick={confirmHandle}>
              {confirmLabel}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}
