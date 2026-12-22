import { useEffect, useEffectEvent, useState } from 'react'
import { useStore } from 'zustand'
import { Center, Loader } from '@mantine/core'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { MoveLine } from 'src/ui/MoveLine'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import { TrainerSession, type TrainerState } from 'src/utils/trainer/session'
import { ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import type { TrainerStats } from 'src/utils/storage/local'
import { useMediaQuery } from 'src/utils/hooks/useMediaQuery'
import { TrainPanel } from './TrainPanel'
import { TrainTitle } from './TrainTitle'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  stats: TrainerStats
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
  onEdit: (sans: string[]) => void
  initialSans?: string[]
}

export function TrainScreen({
  repertoire,
  cards,
  stats,
  onSave,
  onEdit,
  initialSans = [],
}: IProps) {
  const [startedAt] = useState(() => Date.now())
  const store = useCreateBoardStore({ startSans: repertoire.startSans })
  const { fen, lastMove, sans } = useStore(store)
  const { chains, loading } = useChains(repertoire.id)
  const [session, setSession] = useState<TrainerSession | null>(null)
  const [state, setState] = useState<TrainerState | null>(null)
  const [localStats, setLocalStats] = useState(stats)
  const stacked = useMediaQuery('(max-width: 860px)')

  function showState(next: TrainerState) {
    setState(next)
    store.getState().showLine(next.sans, next.sans.length)
  }

  const createSession = useEffectEvent(
    (loaded: Chain[]) =>
      new TrainerSession({
        repertoire,
        chains: loaded,
        cards: ensureCards(
          cards,
          loaded.map((chain) => chain.sans),
          startedAt,
        ),
        now: () => Date.now(),
        startSans: initialSans,
      }),
  )

  const showStarted = useEffectEvent(showState)

  useEffect(() => {
    if (!chains) return
    let cancelled = false
    const next = createSession(chains)
    void next.start().then((started) => {
      if (cancelled) return
      setSession(next)
      showStarted(started)
    })
    return () => {
      cancelled = true
    }
  }, [chains])

  function persist(nextStats = localStats) {
    if (!session) return
    onSave(session.getCards(), nextStats)
  }

  function moveHandle(san: string) {
    if (!session) return
    void session.playMove(san).then((result) => {
      showState(result)
      if (result.lastResult === 'wrong') {
        const nextStats = { ...localStats, misses: localStats.misses + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        return
      }
      if (result.failedRetry && result.lineComplete) {
        const nextStats = { ...localStats, failedRetries: localStats.failedRetries + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        return
      }
      persist()
    })
  }

  function hintHandle() {
    if (!session) return
    void session.hint().then((next) => {
      setState(next)
      const nextStats = { ...localStats, hints: localStats.hints + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
    })
  }

  function solveHandle() {
    if (!session) return
    void session.solve().then((next) => {
      setState(next)
      const nextStats = { ...localStats, solves: localStats.solves + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
    })
  }

  function nextCardHandle() {
    if (!session) return
    void session.nextChain().then(showState)
  }

  if (loading || !chains || !session || !state) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  return (
    <BoardStoreProvider store={store}>
      <div className="layout train-layout">
        {stacked ? <TrainTitle name={repertoire.name} /> : null}
        {stacked ? <MoveLine sans={[...repertoire.startSans, ...sans]} /> : null}
        <div className="train-board-slot">
          <Board
            fen={fen}
            orientation={repertoire.color}
            movableColor={repertoire.color}
            lastMove={lastMove}
            hintSquares={state.hintSquares}
            solveMoves={state.solveMoves}
            successSquare={
              state.lineComplete && state.chainSans.length > 0 ? state.lastMove?.[1] : undefined
            }
            viewOnly={state.lineComplete}
            onMove={moveHandle}
          />
        </div>
        <TrainPanel
          repertoire={repertoire}
          framed={!stacked}
          message={state.message}
          lineComplete={state.lineComplete}
          dueLeft={state.dueLeft}
          misses={localStats.misses}
          onHint={hintHandle}
          onSolve={solveHandle}
          onNextCard={nextCardHandle}
          onEdit={() => onEdit(state.chainSans)}
        />
      </div>
    </BoardStoreProvider>
  )
}
