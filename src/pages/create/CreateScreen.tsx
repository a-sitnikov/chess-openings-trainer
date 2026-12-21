import { useState } from 'react'
import { Board } from 'src/ui/Board'
import { applySans, lastMoveSquares, type Color } from 'src/utils/chess/position'
import type { CreateRepertoireInput } from 'src/utils/repertoire/types'
import { CreatePanel } from './CreatePanel'
import { useOpeningName } from './utils/useOpeningName'

interface IProps {
  onSave: (input: CreateRepertoireInput) => void
}

export function CreateScreen({ onSave }: IProps) {
  const [color, setColor] = useState<Color>('white')
  const [sans, setSans] = useState<string[]>([])
  const fen = applySans(sans).fen()
  const openingName = useOpeningName(fen, sans.length > 0)

  function playSan(san: string) {
    setSans([...sans, san])
  }

  function backHandle() {
    if (sans.length === 0) return
    setSans(sans.slice(0, -1))
  }

  function saveHandle(name: string) {
    onSave({ name, color, startSans: sans })
  }

  return (
    <div className="layout">
      <Board
        fen={fen}
        orientation={color}
        movableColor="both"
        lastMove={lastMoveSquares(sans)}
        onMove={playSan}
      />
      <CreatePanel
        color={color}
        startSans={sans}
        openingName={openingName}
        onColor={setColor}
        onBack={backHandle}
        onSave={saveHandle}
      />
    </div>
  )
}
