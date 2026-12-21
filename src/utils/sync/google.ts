import { CLOUD_SYNC_FILENAME } from './run'
import { loadCloudSyncSession, saveCloudSyncSession } from './session'
import type { CloudSyncProvider, CloudSyncSession } from './types'

export const GOOGLE_CLIENT_ID =
  '364543651653-d9s11lml0tb1tc78j2krt690ddqqev3g.apps.googleusercontent.com'

const PROVIDER_ID = 'google'
const OAUTH_KEY = 'openings-trainer:google:oauth'
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const INFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'
const SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.appdata'
const DRIVE_API = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3'

interface OAuthState {
  state: string
}

export const googleDriveProvider: CloudSyncProvider = {
  id: PROVIDER_ID,
  name: 'Google Drive',
  connectLabel: 'Google',
  iconSrc: `${import.meta.env.BASE_URL}google.svg`,
  connect: connectGoogle,
  completeConnect: completeGoogleConnect,
  loadSession: () => loadCloudSyncSession(PROVIDER_ID),
  download: downloadGoogleFile,
  upload: uploadGoogleFile,
}

async function connectGoogle(): Promise<void> {
  const state = randomString(32)
  sessionStorage.setItem(OAUTH_KEY, JSON.stringify({ state } satisfies OAuthState))
  const url = new URL(AUTHORIZE_URL)
  url.searchParams.set('response_type', 'token')
  url.searchParams.set('client_id', GOOGLE_CLIENT_ID)
  url.searchParams.set('redirect_uri', redirectUri())
  url.searchParams.set('scope', SCOPE)
  url.searchParams.set('state', state)
  window.location.assign(url.toString())
}

async function completeGoogleConnect(signal: AbortSignal): Promise<CloudSyncSession | null> {
  const stored = readOAuthState()
  if (!stored) return null

  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const error = params.get('error')
  const token = params.get('access_token')
  if (!error && !token) return null
  clearOAuthHash()
  sessionStorage.removeItem(OAUTH_KEY)
  if (error || !token) throw new Error('Could not connect Google Drive.')
  if (stored.state !== params.get('state')) {
    throw new Error('Could not connect Google Drive.')
  }

  const infoResponse = await fetch(INFO_URL, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (!infoResponse.ok) throw new Error('Could not connect Google Drive.')
  const info = (await infoResponse.json()) as { name?: string; email?: string }
  const session = {
    account: info.name || info.email || 'Google account',
    token,
  }
  await saveCloudSyncSession(PROVIDER_ID, session)
  return session
}

async function downloadGoogleFile(signal: AbortSignal): Promise<Uint8Array | null> {
  const session = await requireSession()
  const fileId = await findGoogleFileId(session.token, signal)
  if (!fileId) return null

  const fileResponse = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${session.token}` },
    signal,
  })
  if (!fileResponse.ok) throw new Error('Could not sync data.')
  return new Uint8Array(await fileResponse.arrayBuffer())
}

async function uploadGoogleFile(bytes: Uint8Array, signal: AbortSignal): Promise<void> {
  const session = await requireSession()
  const fileId = await findGoogleFileId(session.token, signal)
  if (fileId) {
    const updateResponse = await fetch(`${DRIVE_UPLOAD}/files/${fileId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${session.token}`,
        'Content-Type': 'application/zip',
      },
      body: Uint8Array.from(bytes),
      signal,
    })
    if (!updateResponse.ok) throw new Error('Could not sync data.')
    return
  }

  const metadata = JSON.stringify({
    name: CLOUD_SYNC_FILENAME,
    parents: ['appDataFolder'],
  })
  const body = new Blob([
    `--syncboundary\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--syncboundary\r\nContent-Type: application/zip\r\n\r\n`,
    Uint8Array.from(bytes),
    `\r\n--syncboundary--`,
  ])
  const createResponse = await fetch(`${DRIVE_UPLOAD}/files?uploadType=multipart`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'multipart/related; boundary=syncboundary',
    },
    body,
    signal,
  })
  if (!createResponse.ok) throw new Error('Could not sync data.')
}

async function findGoogleFileId(token: string, signal: AbortSignal): Promise<string | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name='${CLOUD_SYNC_FILENAME}'`,
    fields: 'files(id,name)',
  })
  const listResponse = await fetch(`${DRIVE_API}/files?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (!listResponse.ok) throw new Error('Could not sync data.')
  const payload = (await listResponse.json()) as { files?: Array<{ id?: string }> }
  return payload.files?.[0]?.id ?? null
}

async function requireSession(): Promise<CloudSyncSession> {
  const session = await loadCloudSyncSession(PROVIDER_ID)
  if (!session) throw new Error('Could not sync data.')
  return session
}

function redirectUri(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}

function readOAuthState(): OAuthState | null {
  const raw = sessionStorage.getItem(OAUTH_KEY)
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as OAuthState
    if (typeof value.state !== 'string') return null
    return value
  } catch {
    return null
  }
}

function clearOAuthHash(): void {
  const url = new URL(window.location.href)
  url.hash = ''
  window.history.replaceState({}, '', url)
}

function randomString(length: number): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => (byte % 36).toString(36)).join('')
}
