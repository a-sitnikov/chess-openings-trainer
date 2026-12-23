import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { TrainerStore, TrainerStoreState } from './createTrainerStore'

export const TrainerStoreContext = createContext<TrainerStore | null>(null)

export function useContextTrainerStore<T>(selector: (state: TrainerStoreState) => T): T {
  const store = useContext(TrainerStoreContext)
  if (!store) throw new Error('useContextTrainerStore must be used inside TrainerStoreProvider')
  return useStore(store, selector)
}
