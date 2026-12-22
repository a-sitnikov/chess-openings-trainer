import { useState } from 'react'
import {
  createTrainerStore,
  type TrainerStore,
  type TrainerStoreOptions,
} from './createTrainerStore'

export function useCreateTrainerStore(options: TrainerStoreOptions): TrainerStore {
  const [store] = useState(() => createTrainerStore(options))
  return store
}
