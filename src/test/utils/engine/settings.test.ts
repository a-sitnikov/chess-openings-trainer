import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_ENGINE_SETTINGS,
  loadEngineSettings,
  saveEngineSettings,
} from 'src/utils/engine/settings'
import { clearAppStore, writeKv } from 'src/utils/storage/db'

describe('engine settings', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('returns the current depth and move defaults when nothing is stored', async () => {
    expect(await loadEngineSettings()).toEqual({ depth: 12, moves: 5 })
    expect(DEFAULT_ENGINE_SETTINGS).toEqual({ depth: 12, moves: 5 })
  })

  it('persists depth and moves', async () => {
    await saveEngineSettings({ depth: 18, moves: 3 })

    expect(await loadEngineSettings()).toEqual({ depth: 18, moves: 3 })
  })

  it('falls back to defaults for invalid stored values', async () => {
    await writeKv('openings-trainer:engine', { depth: 'deep', moves: null })

    expect(await loadEngineSettings()).toEqual({ depth: 12, moves: 5 })
  })

  it('clamps stored values into the allowed range', async () => {
    await saveEngineSettings({ depth: 99, moves: 0 })

    expect(await loadEngineSettings()).toEqual({ depth: 30, moves: 1 })
  })
})
