import { Stack, Title } from '@mantine/core'
import { CloudSyncTemplate } from './CloudSyncTemplate'
import { cloudSyncProviders } from 'src/utils/sync/providers'

interface IProps {
  onSynced: () => Promise<void>
}

export function SyncSection({ onSynced }: IProps) {
  return (
    <Stack gap="sm">
      <Title order={2} size="h4">Sync</Title>
      <div className="sync-provider-grid">
        {cloudSyncProviders.map((provider) => (
          <CloudSyncTemplate key={provider.id} provider={provider} onSynced={onSynced} />
        ))}
      </div>
    </Stack>
  )
}
