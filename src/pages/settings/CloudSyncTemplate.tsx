import { useEffect, useRef, useState } from 'react'
import { ActionIcon, Button, Menu, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { CloudSyncDeleteModal } from './CloudSyncDeleteModal'
import { isAbortError } from 'src/utils/error'
import { exportCloudSync, importCloudSync, runCloudSync } from 'src/utils/sync/run'
import { clearCloudSyncSession } from 'src/utils/sync/session'
import type { CloudSyncProvider, CloudSyncSession } from 'src/utils/sync/types'

interface IProps {
  provider: CloudSyncProvider
  onSynced: () => Promise<void>
}

export function CloudSyncTemplate({ provider, onSynced }: IProps) {
  const [session, setSession] = useState<CloudSyncSession | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleteOpened, setDeleteOpened] = useState(false)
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

  function openDeleteHandle() {
    setDeleteOpened(true)
  }

  function closeDeleteHandle() {
    setDeleteOpened(false)
  }

  async function confirmDeleteHandle() {
    setError(null)
    try {
      await clearCloudSyncSession(provider.id)
      setSession(null)
      setDeleteOpened(false)
    } catch (cause) {
      if (isAbortError(cause)) return
      setError(`Could not disconnect ${provider.name}.`)
    }
  }

  async function cloudActionHandle(
    action: (signal: AbortSignal) => Promise<void>,
    complete: string,
    failed: string,
    reload: boolean,
  ) {
    syncAbort.current?.abort()
    const controller = new AbortController()
    syncAbort.current = controller
    setBusy(true)
    setError(null)
    try {
      await action(controller.signal)
      if (reload) await onSynced()
      notifications.show({ message: complete, color: 'green' })
    } catch (cause) {
      if (isAbortError(cause)) return
      notifications.show({ message: failed, color: 'red' })
    } finally {
      if (syncAbort.current === controller) setBusy(false)
    }
  }

  return (
    <>
      {session ? (
        <>
          <img className="sync-provider-icon" src={provider.iconSrc} alt="" width={32} height={32} />
          <Text className="sync-provider-account">{session.account}</Text>
          <Button.Group className="sync-action-group">
            <Button
              miw={96}
              onClick={() =>
                void cloudActionHandle(
                  (signal) => runCloudSync(provider, signal),
                  'Sync complete',
                  'Sync error',
                  true,
                )
              }
              loading={busy}
            >
              Sync
            </Button>
            <Menu position="bottom-end">
              <Menu.Target>
                <Button aria-label="Import or export" disabled={busy} px="xs">
                  ▾
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  onClick={() =>
                    void cloudActionHandle(
                      (signal) => importCloudSync(provider, signal),
                      'Import complete',
                      'Import error',
                      true,
                    )
                  }
                >
                  Import
                </Menu.Item>
                <Menu.Item
                  onClick={() =>
                    void cloudActionHandle(
                      (signal) => exportCloudSync(provider, signal),
                      'Export complete',
                      'Export error',
                      false,
                    )
                  }
                >
                  Export
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Button.Group>
          <ActionIcon
            color="red"
            variant="filled"
            size="input-sm"
            aria-label={`Delete ${provider.name}`}
            disabled={busy}
            onClick={openDeleteHandle}
          >
            ✕
          </ActionIcon>
          <CloudSyncDeleteModal
            providerName={deleteOpened ? provider.name : null}
            onClose={closeDeleteHandle}
            onConfirm={() => void confirmDeleteHandle()}
          />
        </>
      ) : (
        <Button
          className="sync-connect-button"
          variant="default"
          leftSection={
            <img className="sync-provider-icon-sm" src={provider.iconSrc} alt="" width={24} height={24} />
          }
          onClick={() => void connectHandle()}
        >
          {provider.connectLabel}
        </Button>
      )}
      {error && (
        <Text className="sync-provider-error" c="red">
          {error}
        </Text>
      )}
    </>
  )
}
