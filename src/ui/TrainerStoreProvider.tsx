import type { ReactNode } from 'react'
import type { TrainerStore } from 'src/utils/trainer/createTrainerStore'
import { TrainerStoreContext } from 'src/utils/trainer/useContextTrainerStore'

interface IProps {
  store: TrainerStore
  children: ReactNode
}

export function TrainerStoreProvider({ store, children }: IProps) {
  return <TrainerStoreContext value={store}>{children}</TrainerStoreContext>
}
