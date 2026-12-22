import { strToU8, unzipSync, zipSync } from 'fflate'
import { beforeEach, describe, expect, it } from 'vitest'
import { createRepertoire } from 'src/utils/repertoire/chains'
import { clearAppStore } from 'src/utils/storage/db'
import { listRepertoires, putRepertoire } from 'src/utils/storage/local'
import { exportCloudSync, importCloudSync, runCloudSync } from 'src/utils/sync/run'
import type { CloudSyncProvider } from 'src/utils/sync/types'

describe('runCloudSync', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('imports remote data, then uploads the rewritten local zip', async () => {
    const local = createRepertoire({
      name: 'Local',
      color: 'white',
      startSans: ['d4'],
    })
    const remote = createRepertoire({
      name: 'Remote',
      color: 'black',
      startSans: ['e4'],
    })
    await putRepertoire(local)

    let uploaded: Uint8Array | null = null
    const provider: CloudSyncProvider = {
      id: 'test',
      name: 'Test Disk',
      connectLabel: 'Test',
      iconSrc: '/test.svg',
      connect: async () => {},
      completeConnect: async () => null,
      loadSession: async () => ({ account: 'alice', token: 'token-1' }),
      download: async () =>
        zipSync({
          'repertoire.json': strToU8(JSON.stringify({ repertoires: [remote], chains: [] })),
        }),
      upload: async (bytes) => {
        uploaded = bytes
      },
    }

    await runCloudSync(provider, new AbortController().signal)

    expect((await listRepertoires()).map((item) => item.name).sort()).toEqual(['Local', 'Remote'])
    expect(uploaded).not.toBeNull()
    const files = unzipSync(uploaded!)
    const exported = JSON.parse(new TextDecoder().decode(files['repertoire.json'])) as {
      repertoires: Array<{ name: string }>
    }
    expect(exported.repertoires.map((item) => item.name).sort()).toEqual(['Local', 'Remote'])
  })

  it('uploads local data when the remote file is missing', async () => {
    const local = createRepertoire({
      name: 'Local',
      color: 'white',
      startSans: ['d4'],
    })
    await putRepertoire(local)

    let uploaded: Uint8Array | null = null
    const provider: CloudSyncProvider = {
      id: 'test',
      name: 'Test Disk',
      connectLabel: 'Test',
      iconSrc: '/test.svg',
      connect: async () => {},
      completeConnect: async () => null,
      loadSession: async () => ({ account: 'alice', token: 'token-1' }),
      download: async () => null,
      upload: async (bytes) => {
        uploaded = bytes
      },
    }

    await runCloudSync(provider, new AbortController().signal)

    expect(uploaded).not.toBeNull()
    const files = unzipSync(uploaded!)
    const exported = JSON.parse(new TextDecoder().decode(files['repertoire.json'])) as {
      repertoires: Array<{ name: string }>
    }
    expect(exported.repertoires.map((item) => item.name)).toEqual(['Local'])
  })

  it('imports remote data without uploading', async () => {
    const remote = createRepertoire({
      name: 'Remote',
      color: 'black',
      startSans: ['e4'],
    })
    let uploaded = false
    const provider: CloudSyncProvider = {
      id: 'test',
      name: 'Test Disk',
      connectLabel: 'Test',
      iconSrc: '/test.svg',
      connect: async () => {},
      completeConnect: async () => null,
      loadSession: async () => ({ account: 'alice', token: 'token-1' }),
      download: async () =>
        zipSync({
          'repertoire.json': strToU8(JSON.stringify({ repertoires: [remote], chains: [] })),
        }),
      upload: async () => {
        uploaded = true
      },
    }

    await importCloudSync(provider, new AbortController().signal)

    expect((await listRepertoires()).map((item) => item.name)).toEqual(['Remote'])
    expect(uploaded).toBe(false)
  })

  it('uploads local data without downloading', async () => {
    const local = createRepertoire({
      name: 'Local',
      color: 'white',
      startSans: ['d4'],
    })
    await putRepertoire(local)

    let downloaded = false
    let uploaded: Uint8Array | null = null
    const provider: CloudSyncProvider = {
      id: 'test',
      name: 'Test Disk',
      connectLabel: 'Test',
      iconSrc: '/test.svg',
      connect: async () => {},
      completeConnect: async () => null,
      loadSession: async () => ({ account: 'alice', token: 'token-1' }),
      download: async () => {
        downloaded = true
        return null
      },
      upload: async (bytes) => {
        uploaded = bytes
      },
    }

    await exportCloudSync(provider, new AbortController().signal)

    expect(downloaded).toBe(false)
    expect(uploaded).not.toBeNull()
    const files = unzipSync(uploaded!)
    const exported = JSON.parse(new TextDecoder().decode(files['repertoire.json'])) as {
      repertoires: Array<{ name: string }>
    }
    expect(exported.repertoires.map((item) => item.name)).toEqual(['Local'])
  })
})
