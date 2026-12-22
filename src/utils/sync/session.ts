import { deleteKv, readKv, writeKv } from 'src/utils/storage/db'
import type { CloudSyncSession } from './types'

function sessionKey(providerId: string): string {
  return `openings-trainer:sync:${providerId}`
}

export async function loadCloudSyncSession(providerId: string): Promise<CloudSyncSession | null> {
  return (await readKv<CloudSyncSession>(sessionKey(providerId))) ?? null
}

export async function saveCloudSyncSession(
  providerId: string,
  session: CloudSyncSession,
): Promise<void> {
  await writeKv(sessionKey(providerId), session)
}

export async function clearCloudSyncSession(providerId: string): Promise<void> {
  await deleteKv(sessionKey(providerId))
}
