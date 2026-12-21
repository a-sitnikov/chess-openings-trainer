import { useEffect, useRef, useState } from 'react'
import { Button, Group, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { isAbortError } from 'src/utils/error'
import { runCloudSync } from 'src/utils/sync/run'
import type { CloudSyncProvider, CloudSyncSession } from 'src/utils/sync/types'

interface IProps {
  provider: CloudSyncProvider
  onSynced: () => Promise<void>
}

export function CloudSyncTemplate({ provider, onSynced }: IProps) {
  const [session, setSession] = useState<CloudSyncSession | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const syncAbort = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void provider.loadSession().then(
      (next) => {
        if (!controller.signal.aborted) setSession(next)
      },
      (cause: unknown) => {
        if (controller.signal.aborted || isAbortError(cause)) return
        setError(`Could not connect ${provider.name}.`)
      },
    )
    return () => {
      controller.abort()
      syncAbort.current?.abort()
    }
  }, [provider])

  async function connectHandle() {
    setError(null)
    try {
      await provider.connect()
    } catch (cause) {
      if (isAbortError(cause)) return
      setError(`Could not connect ${provider.name}.`)
    }
  }

  async function syncHandle() {
    syncAbort.current?.abort()
    const controller = new AbortController()
    syncAbort.current = controller
    setBusy(true)
    setError(null)
    try {
      await runCloudSync(provider, controller.signal)
      await onSynced()
      notifications.show({ message: 'Sync complete', color: 'green' })
    } catch (cause) {
      if (isAbortError(cause)) return
      notifications.show({ message: 'Sync error', color: 'red' })
    } finally {
      if (syncAbort.current === controller) setBusy(false)
    }
  }

  return (
    <Group gap="sm">
      {session ? (
        <>
          <img className="sync-provider-icon" src={provider.iconSrc} alt="" width={32} height={32} />
          <Text>{session.account}</Text>
          <Button onClick={() => void syncHandle()} loading={busy}>
            Sync
          </Button>
        </>
      ) : (
        <Button
          variant="default"
          leftSection={
            <img className="sync-provider-icon-sm" src={provider.iconSrc} alt="" width={24} height={24} />
          }
          onClick={() => void connectHandle()}
        >
          Yandex
        </Button>
      )}
      {error && <Text c="red">{error}</Text>}
    </Group>
  )
}
