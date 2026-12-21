import { useState } from 'react'
import { createBoardStore, type BoardStore, type BoardStoreOptions } from './createBoardStore'

export function useCreateBoardStore(options: BoardStoreOptions): BoardStore {
  const [store] = useState(() => createBoardStore(options))
  return store
}
