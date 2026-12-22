import { readKv, writeKv } from 'src/utils/storage/db'

export const ENGINE_SETTINGS_KEY = 'openings-trainer:engine'

export const MIN_ENGINE_DEPTH = 1
export const MAX_ENGINE_DEPTH = 30
export const MIN_ENGINE_MOVES = 1
export const MAX_ENGINE_MOVES = 10

export interface EngineSettings {
  depth: number
  moves: number
}

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  depth: 12,
  moves: 5,
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

export function normalizeEngineSettings(value: unknown): EngineSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_ENGINE_SETTINGS }
  const stored = value as Partial<EngineSettings>
  return {
    depth: clampInt(stored.depth, MIN_ENGINE_DEPTH, MAX_ENGINE_DEPTH, DEFAULT_ENGINE_SETTINGS.depth),
    moves: clampInt(stored.moves, MIN_ENGINE_MOVES, MAX_ENGINE_MOVES, DEFAULT_ENGINE_SETTINGS.moves),
  }
}

export async function loadEngineSettings(): Promise<EngineSettings> {
  return normalizeEngineSettings(await readKv(ENGINE_SETTINGS_KEY))
}

export async function saveEngineSettings(settings: EngineSettings): Promise<void> {
  await writeKv(ENGINE_SETTINGS_KEY, normalizeEngineSettings(settings))
}
