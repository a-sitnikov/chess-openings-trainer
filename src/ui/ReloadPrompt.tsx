import { useEffect } from 'react'
import { Button, Group, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { appUpdateStore } from 'src/utils/pwa/appUpdateStore'
import { watchServiceWorkerUpdates } from 'src/utils/pwa/watchUpdates'

const UPDATE_NOTIFICATION_ID = 'app-update'

export function ReloadPrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      watchServiceWorkerUpdates(registration)
    },
  })

  useEffect(() => {
    appUpdateStore.getState().setNeedRefresh(needRefresh)
    appUpdateStore.getState().setUpdateServiceWorker(() => updateServiceWorker(true))
  }, [needRefresh, updateServiceWorker])

  useEffect(() => {
    if (!needRefresh) {
      notifications.hide(UPDATE_NOTIFICATION_ID)
      return
    }

    function laterHandle() {
      notifications.hide(UPDATE_NOTIFICATION_ID)
      setNeedRefresh(false)
    }

    notifications.show({
      id: UPDATE_NOTIFICATION_ID,
      title: 'Update available',
      message: (
        <>
          <Text size="sm">A new version is available.</Text>
          <Group gap="xs" mt="xs">
            <Button size="xs" onClick={() => void updateServiceWorker(true)}>
              Reload
            </Button>
            <Button size="xs" variant="default" onClick={laterHandle}>
              Later
            </Button>
          </Group>
        </>
      ),
      autoClose: false,
      withCloseButton: false,
    })
  }, [needRefresh, setNeedRefresh, updateServiceWorker])

  return null
}
