import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAppStore } from 'src/utils/storage/db'
import { completeCloudSyncConnect } from 'src/utils/sync/providers'
import { loadCloudSyncSession } from 'src/utils/sync/session'

describe('completeCloudSyncConnect', () => {
  beforeEach(async () => {
    await clearAppStore()
    sessionStorage.clear()
    window.history.replaceState({}, '', '/?code=oauth-code&state=oauth-state')
    sessionStorage.setItem(
      'openings-trainer:yandex:pkce',
      JSON.stringify({ verifier: 'verifier-1', state: 'oauth-state' }),
    )
    vi.stubGlobal('fetch', vi.fn(delayedYandexConnectFetch))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lets a remounted caller finish the same Yandex connect', async () => {
    const first = completeCloudSyncConnect(new AbortController().signal)
    const second = completeCloudSyncConnect(new AbortController().signal)

    expect(await first).toBe(true)
    expect(await second).toBe(true)
    expect(await loadCloudSyncSession('yandex')).toEqual({
      account: 'Alice',
      token: 'token-1',
    })
    expect(
      vi.mocked(fetch).mock.calls.filter(([input]) => String(input) === 'https://oauth.yandex.ru/token'),
    ).toHaveLength(1)
  })

  it('still connects when the first caller aborts during Strict Mode remount', async () => {
    vi.stubGlobal('fetch', vi.fn(abortableYandexConnectFetch))
    const first = new AbortController()
    const firstConnect = completeCloudSyncConnect(first.signal)
    first.abort()
    const secondConnect = completeCloudSyncConnect(new AbortController().signal)

    await firstConnect.catch(() => undefined)
    expect(await secondConnect).toBe(true)
    expect(await loadCloudSyncSession('yandex')).toEqual({
      account: 'Alice',
      token: 'token-1',
    })
  })
})

function delayedYandexConnectFetch(input: RequestInfo | URL): Promise<Response> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const url = String(input)
      if (url === 'https://oauth.yandex.ru/token') {
        resolve(jsonResponse({ access_token: 'token-1' }))
        return
      }
      if (url === 'https://login.yandex.ru/info?format=json') {
        resolve(jsonResponse({ display_name: 'Alice', login: 'alice' }))
        return
      }
      reject(new Error(`Unexpected fetch: ${url}`))
    }, 20)
  })
}

function abortableYandexConnectFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const signal = init?.signal
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      void delayedYandexConnectFetch(input).then(resolve, reject)
    }, 20)
    signal?.addEventListener('abort', () => {
      window.clearTimeout(timer)
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    })
  })
}

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response
}
