import { useState } from 'react'
import { useStore } from 'zustand'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import type { Color } from 'src/utils/chess/position'
import type { CreateRepertoireInput } from 'src/utils/repertoire/types'
import { CreatePanel } from './CreatePanel'
import { useOpeningName } from './utils/useOpeningName'

interface IProps {
  onSave: (input: CreateRepertoireInput) => void
  onCancel: () => void
}

export function CreateScreen({ onSave, onCancel }: IProps) {
  const store = useCreateBoardStore({ startSans: [] })
  const [color, setColor] = useState<Color>('white')
  const { sans, fen, lastMove, playSan } = useStore(store)
  const openingName = useOpeningName(fen, sans.length > 0)

  function saveHandle(name: string) {
    onSave({ name, color, startSans: sans })
  }

  return (
    <BoardStoreProvider store={store}>
      <div className="layout">
        <Board
          fen={fen}
          orientation={color}
          movableColor="both"
          lastMove={lastMove}
          onMove={playSan}
        />
        <CreatePanel
          color={color}
          openingName={openingName}
          onColor={setColor}
          onSave={saveHandle}
          onCancel={onCancel}
        />
      </div>
    </BoardStoreProvider>
  )
}
