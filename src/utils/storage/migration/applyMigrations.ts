import type Dexie from 'dexie'
import type { Migration } from './types'
import { migration as v12 } from './v12'

export const CURRENT_VERSION = 12

const migrations: Migration[] = [v12]

export function applyMigrations(db: Dexie): void {
  for (const migration of migrations) {
    if (migration.version > CURRENT_VERSION) continue
    const version = db.version(migration.version).stores(migration.stores)
    if (migration.upgrade) version.upgrade(migration.upgrade)
  }
}
