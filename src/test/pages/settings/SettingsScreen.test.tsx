import { notifications } from '@mantine/notifications'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsScreen } from 'src/pages/settings/SettingsScreen'
import { renderUi } from 'src/test/render'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { clearAppStore } from 'src/utils/storage/db'
import { listRepertoires } from 'src/utils/storage/local'
import { loadEngineSettings, saveEngineSettings } from 'src/utils/engine/settings'
import { loadCloudSyncSession, saveCloudSyncSession } from 'src/utils/sync/session'
import { appUpdateStore, resetAppUpdateStore } from 'src/utils/pwa/appUpdateStore'
import { version } from 'src/version'

beforeEach(async () => {
  await clearAppStore()
})

afterEach(() => {
  notifications.clean()
  cleanup()
  resetAppUpdateStore()
  vi.unstubAllGlobals()
})

describe('SettingsScreen version', () => {
  it('shows the package.json version', () => {
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(screen.getByRole('heading', { name: 'Version' })).toBeInTheDocument()
    expect(screen.getByText(version)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument()
  })

  it('reloads when a new version is waiting', async () => {
    const user = userEvent.setup()
    const updateServiceWorker = vi.fn(async () => undefined)
    appUpdateStore.getState().setNeedRefresh(true)
    appUpdateStore.getState().setUpdateServiceWorker(updateServiceWorker)
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(screen.getByRole('button', { name: 'Reload' }))

    expect(updateServiceWorker).toHaveBeenCalledTimes(1)
  })
})

describe('SettingsScreen engine', () => {
  it('shows the default depth and moves', async () => {
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(screen.getByRole('heading', { name: 'Engine' })).toBeInTheDocument()
    expect(await screen.findByRole('textbox', { name: 'Depth' })).toHaveValue('12')
    expect(screen.getByRole('textbox', { name: 'Moves' })).toHaveValue('5')
  })

  it('loads saved depth and moves', async () => {
    await saveEngineSettings({ depth: 16, moves: 3 })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(await screen.findByRole('textbox', { name: 'Depth' })).toHaveValue('16')
    expect(screen.getByRole('textbox', { name: 'Moves' })).toHaveValue('3')
  })

  it('saves depth and moves from the Engine section', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    const depth = await screen.findByRole('textbox', { name: 'Depth' })
    const moves = screen.getByRole('textbox', { name: 'Moves' })
    await user.clear(depth)
    await user.type(depth, '18')
    await user.tab()
    await user.clear(moves)
    await user.type(moves, '7')
    await user.tab()

    await waitFor(async () => {
      expect(await loadEngineSettings()).toEqual({ depth: 18, moves: 7 })
    })
  })
})

describe('SettingsScreen legal', () => {
  it('links to the privacy policy and terms of service', () => {
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(screen.getByRole('heading', { name: 'Legal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      `${import.meta.env.BASE_URL}privacy.html`,
    )
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute(
      'href',
      `${import.meta.env.BASE_URL}terms.html`,
    )
  })
})

describe('SettingsScreen theme', () => {
  it('switches the color scheme from the Theme section', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(screen.getByRole('heading', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Light' })).not.toBeChecked()
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark')

    await user.click(screen.getByRole('radio', { name: 'Light' }))

    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked()
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light')
  })
})

describe('SettingsScreen export', () => {
  it('opens the export modal with both datasets checked', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))

    const dialog = screen.getByRole('dialog', { name: 'Export' })
    expect(screen.getByRole('heading', { name: 'Import / Export' })).toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: 'Repertoire' })).toBeChecked()
    expect(within(dialog).getByRole('checkbox', { name: 'Train progress' })).toBeChecked()
    expect(within(dialog).getByRole('button', { name: 'Export' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
  })

  it('disables modal export when both datasets are unchecked', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))
    const dialog = screen.getByRole('dialog', { name: 'Export' })
    await user.click(within(dialog).getByRole('checkbox', { name: 'Repertoire' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Train progress' }))

    expect(within(dialog).getByRole('button', { name: 'Export' })).toBeDisabled()
  })

  it('closes the export modal on cancel', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog', { name: 'Export' })).not.toBeInTheDocument()
  })

  it('shows an error when the chosen zip is invalid', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.upload(
      screen.getByLabelText('Import zip'),
      new File(['not a zip'], 'bad.zip', { type: 'application/zip' }),
    )

    expect(await screen.findByText('Could not import data.')).toBeInTheDocument()
  })
})

describe('SettingsScreen sync', () => {
  it('shows a Sync section with Yandex and Google connect buttons', async () => {
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(await screen.findByRole('heading', { name: 'Sync' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yandex' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Google' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Sync' })).not.toBeInTheDocument()
  })

  it('uses the provider connect label on the disconnected button', async () => {
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(await screen.findByRole('button', { name: 'Yandex' })).toBeEnabled()
  })

  it('shows the connected account and Sync button', async () => {
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(await screen.findByText('alice')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Import or export' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Yandex' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete Yandex Disk' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Delete Yandex Disk' })).toHaveTextContent('✕')
    expect(screen.getByRole('button', { name: 'Delete Yandex Disk' })).toHaveAttribute('data-size', 'input-sm')
  })

  it('asks for confirmation before disconnecting a cloud account', async () => {
    const user = userEvent.setup()
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(await screen.findByRole('button', { name: 'Delete Yandex Disk' }))

    expect(screen.getByRole('dialog', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getByText('Disconnect Yandex Disk? The cloud file stays.')).toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog', { name: 'Delete' })).not.toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()
    expect(await loadCloudSyncSession('yandex')).toEqual({ account: 'alice', token: 'token-1' })
  })

  it('disconnects the account and keeps the cloud file', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(await screen.findByRole('button', { name: 'Delete Yandex Disk' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete' })).getByRole('button', { name: 'Delete' }),
    )

    expect(await screen.findByRole('button', { name: 'Yandex' })).toBeEnabled()
    expect(screen.queryByText('alice')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sync' })).not.toBeInTheDocument()
    expect(await loadCloudSyncSession('yandex')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the connected Google account and Sync button', async () => {
    await saveCloudSyncSession('google', { account: 'Alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    expect(await screen.findByText('Alice')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Yandex' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Google' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete Google Drive' })).toBeEnabled()
  })

  it('joins Sync and the import/export dropdown in one button group', async () => {
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    const group = await screen.findByRole('group')
    expect(within(group).getByRole('button', { name: 'Sync' })).toBeEnabled()
    expect(within(group).getByRole('button', { name: 'Import or export' })).toBeEnabled()
  })

  it('opens a dropdown with Import and Export actions', async () => {
    const user = userEvent.setup()
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)

    await user.click(await screen.findByRole('button', { name: 'Import or export' }))

    expect(await screen.findByRole('menuitem', { name: 'Import' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Export' })).toBeInTheDocument()
  })

  it('imports the remote zip, then uploads a rewritten zip', async () => {
    const user = userEvent.setup()
    const onSynced = vi.fn(async () => {})
    const remote = createRepertoire({
      name: 'Remote Openings',
      color: 'black',
      startSans: ['e4'],
    })
    const zip = zipSync({
      'repertoire.json': strToU8(JSON.stringify({ repertoires: [remote], chains: [] })),
    })
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/resources/download')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ href: 'https://downloader.example/file.zip' }),
        }
      }
      if (url === 'https://downloader.example/file.zip') {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength),
        }
      }
      if (url.includes('/resources/upload')) {
        expect(url).toContain('overwrite=true')
        expect(url).toContain(encodeURIComponent('app:/chess-opening-trainer-data.zip'))
        return {
          ok: true,
          status: 200,
          json: async () => ({ href: 'https://uploader.example/upload' }),
        }
      }
      if (url === 'https://uploader.example/upload') {
        expect(init?.method).toBe('PUT')
        return { ok: true, status: 201 }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={onSynced} />)
    await user.click(await screen.findByRole('button', { name: 'Sync' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sync' })).toBeEnabled()
    })
    expect(await screen.findByText('Sync complete')).toBeInTheDocument()
    expect(screen.queryByText('Sync error')).not.toBeInTheDocument()
    expect((await listRepertoires()).map((item) => item.name)).toContain('Remote Openings')
    expect(onSynced).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls.some(([input]) => String(input) === 'https://uploader.example/upload')).toBe(
      true,
    )
  })

  it('shows Sync error when sync fails', async () => {
    const user = userEvent.setup()
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    )

    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)
    await user.click(await screen.findByRole('button', { name: 'Sync' }))

    expect(await screen.findByText('Sync error')).toBeInTheDocument()
    expect(screen.queryByText('Sync complete')).not.toBeInTheDocument()
  })

  it('imports the remote zip without uploading', async () => {
    const user = userEvent.setup()
    const onSynced = vi.fn(async () => {})
    const remote = createRepertoire({
      name: 'Remote Openings',
      color: 'black',
      startSans: ['e4'],
    })
    const zip = zipSync({
      'repertoire.json': strToU8(JSON.stringify({ repertoires: [remote], chains: [] })),
    })
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/resources/download')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ href: 'https://downloader.example/file.zip' }),
        }
      }
      if (url === 'https://downloader.example/file.zip') {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength),
        }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={onSynced} />)
    await user.click(await screen.findByRole('button', { name: 'Import or export' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Import' }))

    expect(await screen.findByText('Import complete')).toBeInTheDocument()
    expect((await listRepertoires()).map((item) => item.name)).toContain('Remote Openings')
    expect(onSynced).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/resources/upload'))).toBe(
      false,
    )
  })

  it('uploads the local zip without downloading', async () => {
    const user = userEvent.setup()
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/resources/upload')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ href: 'https://uploader.example/upload' }),
        }
      }
      if (url === 'https://uploader.example/upload') {
        expect(init?.method).toBe('PUT')
        return { ok: true, status: 201 }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    renderUi(<SettingsScreen onImportReady={() => {}} onSynced={async () => {}} />)
    await user.click(await screen.findByRole('button', { name: 'Import or export' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Export' }))

    expect(await screen.findByText('Export complete')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/resources/download'))).toBe(
      false,
    )
    expect(fetchMock.mock.calls.some(([input]) => String(input) === 'https://uploader.example/upload')).toBe(
      true,
    )
  })
})
