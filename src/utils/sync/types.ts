export interface CloudSyncSession {
  account: string
  token: string
}

export interface CloudSyncProvider {
  id: string
  name: string
  connectLabel: string
  iconSrc: string
  connect: () => Promise<void>
  completeConnect: (signal: AbortSignal) => Promise<CloudSyncSession | null>
  loadSession: () => Promise<CloudSyncSession | null>
  download: (signal: AbortSignal) => Promise<Uint8Array | null>
  upload: (bytes: Uint8Array, signal: AbortSignal) => Promise<void>
}
