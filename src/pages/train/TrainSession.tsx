import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { MoveLine } from 'src/ui/MoveLine'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import { sideToMove } from 'src/utils/chess/position'
import { useMediaQuery } from 'src/utils/hooks/useMediaQuery'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import type { TrainerStats } from 'src/utils/storage/local'
import {
  TRAINER_REPLY_DELAY_MS,
  TRAINER_START_DELAY_MS,
  TRAINER_WRONG_REVERT_MS,
} from 'src/utils/trainer/delays'
import { useCreateTrainerStore } from 'src/utils/trainer/useCreateTrainerStore'
import { TrainPanel } from './TrainPanel'
import { TrainTitle } from './TrainTitle'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  stats: TrainerStats
  chains: Chain[]
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
  onEdit: (sans: string[]) => void
  initialSans: string[]
}

export function TrainSession({
  repertoire,
  cards,
  stats,
  chains,
  onSave,
  onEdit,
  initialSans,
}: IProps) {
  const [startedAt] = useState(() => Date.now())
  const boardStore = useCreateBoardStore({ startSans: repertoire.startSans })
  const trainerStore = useCreateTrainerStore({
    repertoire,
    chains,
    cards: ensureCards(
      cards,
      chains.map((chain) => chain.sans),
      startedAt,
    ),
    now: () => Date.now(),
    startSans: initialSans,
  })
  const sans = useStore(boardStore, (state) => state.sans)
  const {
    fen,
    lineComplete,
    lastMove,
    hintSquares,
    solveMoves,
    failSquare,
    chainSans,
    failedRetry,
    message,
    dueLeft,
  } = useStore(
    trainerStore,
    useShallow((state) => ({
      fen: state.fen,
      lineComplete: state.lineComplete,
      lastMove: state.lastMove,
      hintSquares: state.hintSquares,
      solveMoves: state.solveMoves,
      failSquare: state.failSquare,
      chainSans: state.chainSans,
      failedRetry: state.failedRetry,
      message: state.message,
      dueLeft: state.dueLeft,
    })),
  )
  const [localStats, setLocalStats] = useState(stats)
  // Locked until the mount effect decides whose turn it is.
  const [busy, setBusy] = useState(true)
  const playId = useRef(0)
  const stacked = useMediaQuery('(max-width: 860px)')

  const showAccepted = useCallback(() => {
    const accepted = trainerStore.getState().sans
    boardStore.getState().showLine(accepted, accepted.length)
  }, [boardStore, trainerStore])

  const playOpponentIntro = useCallback(
    async (id: number, isCancelled: () => boolean) => {
      const current = trainerStore.getState()
      if (current.lineComplete || sideToMove(current.fen) === repertoire.color) {
        setBusy(false)
        return
      }
      setBusy(true)
      await wait(TRAINER_START_DELAY_MS)
      if (isCancelled() || playId.current !== id) return
      trainerStore.getState().playOpponentMoves()
      showAccepted()
      setBusy(false)
    },
    [repertoire.color, showAccepted, trainerStore],
  )

  useEffect(() => {
    let cancelled = false
    const id = ++playId.current
    trainerStore.getState().start()
    showAccepted()
    void playOpponentIntro(id, () => cancelled)
    return () => {
      cancelled = true
      playId.current += 1
    }
  }, [playOpponentIntro, showAccepted, trainerStore])

  function persist(nextStats = localStats) {
    onSave(trainerStore.getState().getCards(), nextStats)
  }

  function moveHandle(san: string) {
    if (busy) return
    const id = playId.current
    trainerStore.getState().playMove(san)
    const result = trainerStore.getState()
    if (result.lastResult === 'wrong') {
      const nextStats = { ...localStats, misses: localStats.misses + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
      setBusy(true)
      void wait(TRAINER_WRONG_REVERT_MS).then(() => {
        if (playId.current !== id) return
        trainerStore.getState().revertWrongMove()
        setBusy(false)
      })
      return
    }
    showAccepted()
    if (result.failedRetry && result.lineComplete) {
      const nextStats = { ...localStats, failedRetries: localStats.failedRetries + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
      return
    }
    persist()
    if (result.lineComplete) return
    setBusy(true)
    void wait(TRAINER_REPLY_DELAY_MS).then(() => {
      if (playId.current !== id) return
      trainerStore.getState().playOpponentMoves()
      showAccepted()
      setBusy(false)
    })
  }

  function hintHandle() {
    if (busy) return
    trainerStore.getState().hint()
    const nextStats = { ...localStats, hints: localStats.hints + 1 }
    setLocalStats(nextStats)
    persist(nextStats)
  }

  function solveHandle() {
    if (busy) return
    trainerStore.getState().solve()
    const nextStats = { ...localStats, solves: localStats.solves + 1 }
    setLocalStats(nextStats)
    persist(nextStats)
  }

  function nextCardHandle() {
    const id = ++playId.current
    setBusy(true)
    trainerStore.getState().nextChain()
    showAccepted()
    void playOpponentIntro(id, () => playId.current !== id)
  }

  return (
    <BoardStoreProvider store={boardStore}>
      <div className="layout train-layout">
        {stacked ? <TrainTitle name={repertoire.name} /> : null}
        {stacked ? <MoveLine sans={[...repertoire.startSans, ...sans]} /> : null}
        <div className="train-board-slot">
          <Board
            fen={fen}
            orientation={repertoire.color}
            movableColor={repertoire.color}
            locked={busy || lineComplete}
            lastMove={lastMove ?? undefined}
            hintSquares={hintSquares}
            solveMoves={solveMoves}
            failSquare={failSquare ?? undefined}
            successSquare={
              lineComplete && chainSans.length > 0 ? lastMove?.[1] : undefined
            }
            successTone={failedRetry ? 'gray' : 'green'}
            viewOnly={lineComplete}
            onMove={moveHandle}
          />
        </div>
        <TrainPanel
          repertoire={repertoire}
          framed={!stacked}
          message={message}
          lineComplete={lineComplete}
          dueLeft={dueLeft}
          misses={localStats.misses}
          onHint={hintHandle}
          onSolve={solveHandle}
          onNextCard={nextCardHandle}
          onEdit={() => onEdit(chainSans)}
        />
      </div>
    </BoardStoreProvider>
  )
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
