import { repsDb } from './repsDb'

export async function readOpeningName(key: string): Promise<string | null | undefined> {
  return (await repsDb.openingNames.get(key)) as string | null | undefined
}

export async function writeOpeningName(key: string, name: string | null): Promise<void> {
  await repsDb.openingNames.put(name, key)
}

export async function clearOpeningNames(): Promise<void> {
  await repsDb.openingNames.clear()
}
