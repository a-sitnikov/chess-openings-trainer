import { notifications } from '@mantine/notifications'
import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReloadPrompt } from 'src/ui/ReloadPrompt'
import { renderUi } from 'src/test/render'
import { appUpdateStore, resetAppUpdateStore } from 'src/utils/pwa/appUpdateStore'

const sw = vi.hoisted(() => ({
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(async () => undefined),
}))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [sw.needRefresh, sw.setNeedRefresh],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: sw.updateServiceWorker,
  }),
}))

beforeEach(() => {
  sw.needRefresh = false
  sw.setNeedRefresh.mockReset()
  sw.updateServiceWorker.mockReset()
  resetAppUpdateStore()
})

afterEach(() => {
  notifications.clean()
  cleanup()
})

describe('ReloadPrompt', () => {
  it('hides the update prompt when no refresh is waiting', () => {
    renderUi(<ReloadPrompt />)

    expect(screen.queryByText('A new version is available.')).not.toBeInTheDocument()
    expect(appUpdateStore.getState().needRefresh).toBe(false)
  })

  it('shows Reload and Later when a new version is waiting', async () => {
    sw.needRefresh = true
    renderUi(<ReloadPrompt />)

    expect(await screen.findByText('A new version is available.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Later' })).toBeInTheDocument()
    expect(appUpdateStore.getState().needRefresh).toBe(true)
  })

  it('reloads onto the waiting version', async () => {
    const user = userEvent.setup()
    sw.needRefresh = true
    renderUi(<ReloadPrompt />)

    await user.click(await screen.findByRole('button', { name: 'Reload' }))

    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true)
  })

  it('dismisses the prompt until the next visit', async () => {
    const user = userEvent.setup()
    sw.needRefresh = true
    renderUi(<ReloadPrompt />)

    await user.click(await screen.findByRole('button', { name: 'Later' }))

    expect(sw.setNeedRefresh).toHaveBeenCalledWith(false)
  })
})
