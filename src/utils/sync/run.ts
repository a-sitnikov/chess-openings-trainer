import { buildExportZip } from 'src/utils/export/zip'
import { applyImport } from 'src/utils/import/apply'
import { parseImportZip } from 'src/utils/import/parse'
import type { CloudSyncProvider } from './types'

export const CLOUD_SYNC_FILENAME = 'chess-opening-trainer-data.zip'

export async function importCloudSync(
  provider: CloudSyncProvider,
  signal: AbortSignal,
): Promise<void> {
  const remote = await provider.download(signal)
  if (remote) {
    await applyImport(parseImportZip(remote), { repertoire: true, trainProgress: true })
  }
}

export async function exportCloudSync(
  provider: CloudSyncProvider,
  signal: AbortSignal,
): Promise<void> {
  await provider.upload(
    await buildExportZip({ repertoire: true, trainProgress: true }),
    signal,
  )
}

export async function runCloudSync(
  provider: CloudSyncProvider,
  signal: AbortSignal,
): Promise<void> {
  await importCloudSync(provider, signal)
  await exportCloudSync(provider, signal)
}
