import { createStore } from 'zustand/vanilla'
import { applySans, lastMoveSquares } from 'src/utils/chess/position'

interface BoardPosition {
  startSans: string[]
  line: string[]
  ply: number
  sans: string[]
  fen: string
  lastMove: [string, string] | undefined
  canBack: boolean
  canForward: boolean
}

export interface BoardState extends BoardPosition {
  playSan: (san: string) => void
  back: () => void
  forward: () => void
  reset: () => void
  showLine: (line: string[], ply: number) => void
}

export type BoardStore = ReturnType<typeof createBoardStore>

export interface BoardStoreOptions {
  startSans: string[]
  line?: string[]
  ply?: number
}

function boardPosition(startSans: string[], line: string[], ply: number): BoardPosition {
  const clamped = Math.min(Math.max(ply, 0), line.length)
  const sans = line.slice(0, clamped)
  return {
    startSans,
    line,
    ply: clamped,
    sans,
    fen: applySans([...startSans, ...sans]).fen(),
    lastMove: lastMoveSquares([...startSans, ...sans]),
    canBack: clamped > 0,
    canForward: clamped < line.length,
  }
}

export function createBoardStore({ startSans, line = [], ply = line.length }: BoardStoreOptions) {
  return createStore<BoardState>()((set, get) => ({
    ...boardPosition(startSans, line, ply),
    playSan: (san) => {
      const { line, ply } = get()
      const nextLine = [...line.slice(0, ply), san]
      set(boardPosition(startSans, nextLine, nextLine.length))
    },
    back: () => {
      const { line, ply, canBack } = get()
      if (canBack) set(boardPosition(startSans, line, ply - 1))
    },
    forward: () => {
      const { line, ply, canForward } = get()
      if (canForward) set(boardPosition(startSans, line, ply + 1))
    },
    reset: () => {
      if (get().line.length > 0) set(boardPosition(startSans, [], 0))
    },
    showLine: (line, ply) => set(boardPosition(startSans, line, ply)),
  }))
}
