import { useState, type ChangeEvent } from 'react'
import { Button, Checkbox, Group, Modal, Stack, Text } from '@mantine/core'
import { buildExportZip, downloadExportZip, exportFilename } from 'src/utils/export/zip'

interface IProps {
  opened: boolean
  onClose: () => void
}

export function ExportModal({ opened, onClose }: IProps) {
  const [repertoire, setRepertoire] = useState(true)
  const [trainProgress, setTrainProgress] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function closeHandle() {
    setRepertoire(true)
    setTrainProgress(true)
    setError(null)
    onClose()
  }

  function repertoireHandle(event: ChangeEvent<HTMLInputElement>) {
    setRepertoire(event.currentTarget.checked)
  }

  function trainProgressHandle(event: ChangeEvent<HTMLInputElement>) {
    setTrainProgress(event.currentTarget.checked)
  }

  async function downloadHandle() {
    setError(null)
    try {
      downloadExportZip(
        await buildExportZip({ repertoire, trainProgress }),
        exportFilename(new Date()),
      )
      closeHandle()
    } catch {
      setError('Could not export data.')
    }
  }

  return (
    <Modal opened={opened} onClose={closeHandle} title="Export">
      <Stack>
        <Checkbox label="Repertoire" checked={repertoire} onChange={repertoireHandle} />
        <Checkbox label="Train progress" checked={trainProgress} onChange={trainProgressHandle} />
        {error && <Text c="red">Could not export data.</Text>}
        <Group justify="flex-end">
          <Button variant="default" onClick={closeHandle}>
            Cancel
          </Button>
          <Button onClick={() => void downloadHandle()} disabled={!repertoire && !trainProgress}>
            Export
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
