import type { CloudSyncProvider } from './types'
import { yandexDiskProvider } from './yandex'

export const cloudSyncProviders: CloudSyncProvider[] = [yandexDiskProvider]

let connectPromise: Promise<boolean> | null = null

export async function completeCloudSyncConnect(
  _signal: AbortSignal,
): Promise<boolean> {
  connectPromise ??= runCloudSyncConnect().finally(() => {
    connectPromise = null
  })
  return connectPromise
}

async function runCloudSyncConnect(): Promise<boolean> {
  const signal = new AbortController().signal
  let connected = false
  for (const provider of cloudSyncProviders) {
    const session = await provider.completeConnect(signal)
    if (session) connected = true
  }
  return connected
}
