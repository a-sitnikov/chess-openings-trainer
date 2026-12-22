import { CLOUD_SYNC_FILENAME } from './run'
import { loadCloudSyncSession, saveCloudSyncSession } from './session'
import type { CloudSyncProvider, CloudSyncSession } from './types'

export const YANDEX_CLIENT_ID = '101ce9f5e3044276aed7cbf8508c24c9'

const PROVIDER_ID = 'yandex'
const DISK_PATH = `app:/${CLOUD_SYNC_FILENAME}`
const PKCE_KEY = 'openings-trainer:yandex:pkce'
const AUTHORIZE_URL = 'https://oauth.yandex.ru/authorize'
const TOKEN_URL = 'https://oauth.yandex.ru/token'
const INFO_URL = 'https://login.yandex.ru/info?format=json'
const DISK_API = 'https://cloud-api.yandex.net/v1/disk'

interface PkceState {
  verifier: string
  state: string
}

export const yandexDiskProvider: CloudSyncProvider = {
  id: PROVIDER_ID,
  name: 'Yandex Disk',
  connectLabel: 'Yandex',
  iconSrc: `${import.meta.env.BASE_URL}yandex.svg`,
  connect: connectYandex,
  completeConnect: completeYandexConnect,
  loadSession: () => loadCloudSyncSession(PROVIDER_ID),
  download: downloadYandexFile,
  upload: uploadYandexFile,
}

async function connectYandex(): Promise<void> {
  const verifier = randomString(64)
  const state = randomString(32)
  sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state } satisfies PkceState))
  const url = new URL(AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', YANDEX_CLIENT_ID)
  url.searchParams.set('redirect_uri', redirectUri())
  url.searchParams.set('scope', 'login:info cloud_api:disk.app_folder')
  url.searchParams.set('state', state)
  url.searchParams.set('code_challenge', await pkceChallenge(verifier))
  url.searchParams.set('code_challenge_method', 'S256')
  window.location.assign(url.toString())
}

async function completeYandexConnect(signal: AbortSignal): Promise<CloudSyncSession | null> {
  const stored = readPkce()
  if (!stored) return null

  const params = new URLSearchParams(window.location.search)
  const error = params.get('error')
  const code = params.get('code')
  if (!error && !code) return null
  clearOAuthParams()
  sessionStorage.removeItem(PKCE_KEY)
  if (error || !code) throw new Error('Could not connect Yandex Disk.')
  if (stored.state !== params.get('state')) {
    throw new Error('Could not connect Yandex Disk.')
  }

  const tokenResponse = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: YANDEX_CLIENT_ID,
      code_verifier: stored.verifier,
      redirect_uri: redirectUri(),
    }),
    signal,
  })
  if (!tokenResponse.ok) throw new Error('Could not connect Yandex Disk.')
  const tokenPayload = (await tokenResponse.json()) as { access_token?: string }
  if (!tokenPayload.access_token) throw new Error('Could not connect Yandex Disk.')

  const infoResponse = await fetch(INFO_URL, {
    headers: { Authorization: `OAuth ${tokenPayload.access_token}` },
    signal,
  })
  if (!infoResponse.ok) throw new Error('Could not connect Yandex Disk.')
  const info = (await infoResponse.json()) as { login?: string; display_name?: string }
  const session = {
    account: info.display_name || info.login || 'Yandex account',
    token: tokenPayload.access_token,
  }
  await saveCloudSyncSession(PROVIDER_ID, session)
  return session
}

async function downloadYandexFile(signal: AbortSignal): Promise<Uint8Array | null> {
  const session = await requireSession()
  const linkResponse = await fetch(
    `${DISK_API}/resources/download?path=${encodeURIComponent(DISK_PATH)}`,
    {
      headers: { Authorization: `OAuth ${session.token}` },
      signal,
    },
  )
  if (linkResponse.status === 404) return null
  if (!linkResponse.ok) throw new Error('Could not sync data.')
  const link = (await linkResponse.json()) as { href?: string }
  if (!link.href) throw new Error('Could not sync data.')

  const fileResponse = await fetch(link.href, {
    headers: { Authorization: `OAuth ${session.token}` },
    referrerPolicy: 'no-referrer',
    signal,
  })
  if (!fileResponse.ok) throw new Error('Could not sync data.')
  return new Uint8Array(await fileResponse.arrayBuffer())
}

async function uploadYandexFile(bytes: Uint8Array, signal: AbortSignal): Promise<void> {
  const session = await requireSession()
  const linkResponse = await fetch(
    `${DISK_API}/resources/upload?path=${encodeURIComponent(DISK_PATH)}&overwrite=true`,
    {
      headers: { Authorization: `OAuth ${session.token}` },
      signal,
    },
  )
  if (!linkResponse.ok) throw new Error('Could not sync data.')
  const link = (await linkResponse.json()) as { href?: string }
  if (!link.href) throw new Error('Could not sync data.')

  const uploadResponse = await fetch(link.href, {
    method: 'PUT',
    body: Uint8Array.from(bytes),
    signal,
  })
  if (!uploadResponse.ok) throw new Error('Could not sync data.')
}

async function requireSession(): Promise<CloudSyncSession> {
  const session = await loadCloudSyncSession(PROVIDER_ID)
  if (!session) throw new Error('Could not sync data.')
  return session
}

function redirectUri(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}

function readPkce(): PkceState | null {
  const raw = sessionStorage.getItem(PKCE_KEY)
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as PkceState
    if (typeof value.verifier !== 'string' || typeof value.state !== 'string') return null
    return value
  } catch {
    return null
  }
}

function clearOAuthParams(): void {
  const url = new URL(window.location.href)
  url.searchParams.delete('code')
  url.searchParams.delete('state')
  url.searchParams.delete('error')
  url.searchParams.delete('error_description')
  window.history.replaceState({}, '', url)
}

function randomString(length: number): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => (byte % 36).toString(36)).join('')
}

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
