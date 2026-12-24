import { useRef, useState, type ChangeEvent } from 'react'
import { Button, Group, Stack, Text, Title } from '@mantine/core'
import { useStore } from 'zustand'
import { EngineSettingsSection } from './EngineSettingsSection'
import { ExportModal } from './ExportModal'
import { LegalSection } from './LegalSection'
import { SyncSection } from './SyncSection'
import { ColorSchemeSwitcher } from 'src/ui/ColorSchemeSwitcher'
import { readImportFile, type ImportPayload } from 'src/utils/import/parse'
import { appUpdateStore } from 'src/utils/pwa/appUpdateStore'
import { version } from 'src/version'

interface IProps {
  onImportReady: (payload: ImportPayload) => void
  onSynced: () => Promise<void>
}

export function SettingsScreen({ onImportReady, onSynced }: IProps) {
  const [exportOpened, setExportOpened] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const needRefresh = useStore(appUpdateStore, (state) => state.needRefresh)
  const updateServiceWorker = useStore(appUpdateStore, (state) => state.updateServiceWorker)

  function importHandle() {
    fileInput.current?.click()
  }

  async function fileHandle(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setError(null)
    try {
      onImportReady(await readImportFile(file))
    } catch {
      setError('Could not import data.')
    }
  }

  return (
    <Stack gap="xl">
      <Stack gap="sm">
        <Title order={2} size="h4">Theme</Title>
        <Group>
          <ColorSchemeSwitcher />
        </Group>
      </Stack>
      <EngineSettingsSection />
      <Stack gap="sm">
        <Title order={2} size="h4">Import / Export</Title>
        <Group>
          <Button onClick={importHandle}>Import</Button>
          <Button onClick={() => setExportOpened(true)}>Export</Button>
        </Group>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,application/zip"
          aria-label="Import zip"
          hidden
          onChange={(event) => void fileHandle(event)}
        />
        {error && <Text c="red">Could not import data.</Text>}
        <ExportModal opened={exportOpened} onClose={() => setExportOpened(false)} />
      </Stack>
      <SyncSection onSynced={onSynced} />
      <LegalSection />
      <Stack gap="sm">
        <Title order={2} size="h4">Version</Title>
        <Text>{version}</Text>
        {needRefresh && (
          <Group>
            <Button onClick={() => void updateServiceWorker()}>Reload</Button>
          </Group>
        )}
      </Stack>
    </Stack>
  )
}
