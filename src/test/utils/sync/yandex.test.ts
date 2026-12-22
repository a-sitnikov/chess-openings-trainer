import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAppStore } from 'src/utils/storage/db'
import { saveCloudSyncSession } from 'src/utils/sync/session'
import { YANDEX_CLIENT_ID, yandexDiskProvider } from 'src/utils/sync/yandex'

describe('yandexDiskProvider', () => {
  beforeEach(async () => {
    await clearAppStore()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('starts Yandex OAuth with the app client id', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, origin: 'http://localhost:5173' })

    await yandexDiskProvider.connect()

    expect(assign).toHaveBeenCalledOnce()
    const url = new URL(String(assign.mock.calls[0]?.[0]))
    expect(url.origin + url.pathname).toBe('https://oauth.yandex.ru/authorize')
    expect(url.searchParams.get('response_type')).toBe('code')
    expect(url.searchParams.get('client_id')).toBe(YANDEX_CLIENT_ID)
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:5173/')
    expect(url.searchParams.get('scope')).toBe('login:info cloud_api:disk.app_folder')
  })

  it('ignores an OAuth return when Yandex PKCE is absent', async () => {
    window.history.replaceState({}, '', '/?code=oauth-code&state=oauth-state')

    expect(await yandexDiskProvider.completeConnect(new AbortController().signal)).toBeNull()
    expect(window.location.search).toBe('?code=oauth-code&state=oauth-state')
  })

  it('downloads the fixed sync file from the app folder', async () => {
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    const bytes = new Uint8Array([1, 2, 3])
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/resources/download')) {
          expect(url).toContain(encodeURIComponent('app:/chess-opening-trainer-data.zip'))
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
            arrayBuffer: async () => bytes.buffer,
          }
        }
        throw new Error(`Unexpected fetch: ${url}`)
      }),
    )

    expect(await yandexDiskProvider.download(new AbortController().signal)).toEqual(bytes)
  })

  it('downloads the Yandex file without sending a Referer', async () => {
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
          arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
        }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    await yandexDiskProvider.download(new AbortController().signal)

    expect(fetchMock).toHaveBeenCalledWith(
      'https://downloader.example/file.zip',
      expect.objectContaining({ referrerPolicy: 'no-referrer' }),
    )
  })

  it('returns null when the remote sync file is missing', async () => {
    await saveCloudSyncSession('yandex', { account: 'alice', token: 'token-1' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
        json: async () => ({}),
      })),
    )

    expect(await yandexDiskProvider.download(new AbortController().signal)).toBeNull()
  })
})
