import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAppStore } from 'src/utils/storage/db'
import { loadCloudSyncSession, saveCloudSyncSession } from 'src/utils/sync/session'
import { GOOGLE_CLIENT_ID, googleDriveProvider } from 'src/utils/sync/google'

describe('googleDriveProvider', () => {
  beforeEach(async () => {
    await clearAppStore()
    sessionStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('starts Google OAuth with the app client id', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, origin: 'http://localhost:5173' })

    await googleDriveProvider.connect()

    expect(assign).toHaveBeenCalledOnce()
    const url = new URL(String(assign.mock.calls[0]?.[0]))
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(url.searchParams.get('response_type')).toBe('token')
    expect(url.searchParams.get('client_id')).toBe(GOOGLE_CLIENT_ID)
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:5173/')
    expect(url.searchParams.get('scope')).toBe(
      'openid email profile https://www.googleapis.com/auth/drive.appdata',
    )
  })

  it('ignores an OAuth return when Google state is absent', async () => {
    window.history.replaceState({}, '', '/#access_token=token-1&state=oauth-state')

    expect(await googleDriveProvider.completeConnect(new AbortController().signal)).toBeNull()
    expect(window.location.hash).toBe('#access_token=token-1&state=oauth-state')
  })

  it('saves the Google account after a valid OAuth return', async () => {
    window.history.replaceState({}, '', '/#access_token=token-1&state=oauth-state&token_type=Bearer')
    sessionStorage.setItem(
      'openings-trainer:google:oauth',
      JSON.stringify({ state: 'oauth-state' }),
    )
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === 'https://www.googleapis.com/oauth2/v3/userinfo') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ name: 'Alice', email: 'alice@example.com' }),
        }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    expect(await googleDriveProvider.completeConnect(new AbortController().signal)).toEqual({
      account: 'Alice',
      token: 'token-1',
    })
    expect(await loadCloudSyncSession('google')).toEqual({
      account: 'Alice',
      token: 'token-1',
    })
    expect(window.location.hash).toBe('')
  })

  it('returns null when the remote sync file is missing', async () => {
    await saveCloudSyncSession('google', { account: 'alice', token: 'token-1' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        expect(url).toContain('spaces=appDataFolder')
        expect(decodeURIComponent(url)).toContain("name='chess-opening-trainer-data.zip'")
        return {
          ok: true,
          status: 200,
          json: async () => ({ files: [] }),
        }
      }),
    )

    expect(await googleDriveProvider.download(new AbortController().signal)).toBeNull()
  })

  it('downloads the fixed sync file from the app data folder', async () => {
    await saveCloudSyncSession('google', { account: 'alice', token: 'token-1' })
    const bytes = new Uint8Array([1, 2, 3])
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        expect((init?.headers as { Authorization?: string } | undefined)?.Authorization).toBe(
          'Bearer token-1',
        )
        if (url.includes('/drive/v3/files?')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ files: [{ id: 'file-1', name: 'chess-opening-trainer-data.zip' }] }),
          }
        }
        if (url === 'https://www.googleapis.com/drive/v3/files/file-1?alt=media') {
          return {
            ok: true,
            status: 200,
            arrayBuffer: async () => bytes.buffer,
          }
        }
        throw new Error(`Unexpected fetch: ${url}`)
      }),
    )

    expect(await googleDriveProvider.download(new AbortController().signal)).toEqual(bytes)
  })

  it('creates the sync file when it is missing', async () => {
    await saveCloudSyncSession('google', { account: 'alice', token: 'token-1' })
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/drive/v3/files?')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ files: [] }),
        }
      }
      if (url === 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart') {
        expect(init?.method).toBe('POST')
        return { ok: true, status: 200, json: async () => ({ id: 'file-1' }) }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    await googleDriveProvider.upload(new Uint8Array([1, 2, 3]), new AbortController().signal)

    expect(
      fetchMock.mock.calls.some(
        ([input]) =>
          String(input) === 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      ),
    ).toBe(true)
  })

  it('overwrites the sync file when it already exists', async () => {
    await saveCloudSyncSession('google', { account: 'alice', token: 'token-1' })
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/drive/v3/files?')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ files: [{ id: 'file-1', name: 'chess-opening-trainer-data.zip' }] }),
        }
      }
      if (url === 'https://www.googleapis.com/upload/drive/v3/files/file-1?uploadType=media') {
        expect(init?.method).toBe('PATCH')
        return { ok: true, status: 200, json: async () => ({ id: 'file-1' }) }
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    await googleDriveProvider.upload(new Uint8Array([1, 2, 3]), new AbortController().signal)

    expect(
      fetchMock.mock.calls.some(
        ([input]) =>
          String(input) ===
          'https://www.googleapis.com/upload/drive/v3/files/file-1?uploadType=media',
      ),
    ).toBe(true)
  })
})
