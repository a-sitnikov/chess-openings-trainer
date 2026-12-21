import { useState } from 'react'
import { Button, Group, Stack, Title } from '@mantine/core'
import { ExportModal } from './ExportModal'

export function SettingsScreen() {
  const [exportOpened, setExportOpened] = useState(false)

  return (
    <Stack gap="sm">
      <Title order={2}>Settings</Title>
      <Group>
        <Button onClick={() => setExportOpened(true)}>Export</Button>
        <Button>Import</Button>
      </Group>
      <ExportModal opened={exportOpened} onClose={() => setExportOpened(false)} />
    </Stack>
  )
}
