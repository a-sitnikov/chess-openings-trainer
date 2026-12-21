import type { ReactNode } from 'react'
import type { BoardStore } from 'src/utils/board/createBoardStore'
import { BoardStoreContext } from 'src/utils/board/useContextBoardStore'

interface IProps {
  store: BoardStore
  children: ReactNode
}

export function BoardStoreProvider({ store, children }: IProps) {
  return <BoardStoreContext value={store}>{children}</BoardStoreContext>
}
