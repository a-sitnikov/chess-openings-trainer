import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { BoardState, BoardStore } from './createBoardStore'

export const BoardStoreContext = createContext<BoardStore | null>(null)

export function useContextBoardStore<T>(selector: (state: BoardState) => T): T {
  const store = useContext(BoardStoreContext)
  if (!store) throw new Error('useContextBoardStore must be used inside BoardStoreProvider')
  return useStore(store, selector)
}
