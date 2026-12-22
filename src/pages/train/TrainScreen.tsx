import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { Center, Loader } from '@mantine/core'
import { Board } from 'src/ui/Board'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { MoveLine } from 'src/ui/MoveLine'
import { useCreateBoardStore } from 'src/utils/board/useCreateBoardStore'
import { sideToMove } from 'src/utils/chess/position'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import {
  TRAINER_REPLY_DELAY_MS,
  TRAINER_START_DELAY_MS,
  TRAINER_WRONG_REVERT_MS,
} from 'src/utils/trainer/delays'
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
  const { sans } = useStore(store)
  const { chains, loading } = useChains(repertoire.id)
  const [session, setSession] = useState<TrainerSession | null>(null)
  const [state, setState] = useState<TrainerState | null>(null)
  const [localStats, setLocalStats] = useState(stats)
  const [busy, setBusy] = useState(false)
  const playId = useRef(0)
  const stacked = useMediaQuery('(max-width: 860px)')

  function showAccepted(next: TrainerState) {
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

  const showStarted = useEffectEvent(showAccepted)

  const playOpponentIntro = useCallback(
    async (active: TrainerSession, id: number, isCancelled: () => boolean) => {
      const current = active.getState()
      if (current.lineComplete || sideToMove(current.fen) === repertoire.color) {
        setBusy(false)
        return
      }
      setBusy(true)
      await wait(TRAINER_START_DELAY_MS)
      if (isCancelled() || playId.current !== id) return
      const next = await active.playOpponentMoves()
      setState(next)
      store.getState().showLine(next.sans, next.sans.length)
      setBusy(false)
    },
    [repertoire.color, store],
  )

  useEffect(() => {
    if (!chains) return
    let cancelled = false
    const id = ++playId.current
    const next = createSession(chains)
    void (async () => {
      const started = await next.start()
      if (cancelled || playId.current !== id) return
      setSession(next)
      showStarted(started)
      await playOpponentIntro(next, id, () => cancelled)
    })()
    return () => {
      cancelled = true
      playId.current += 1
    }
  }, [chains, playOpponentIntro])

  function persist(nextStats = localStats) {
    if (!session) return
    onSave(session.getCards(), nextStats)
  }

  function moveHandle(san: string) {
    if (!session || busy) return
    const id = playId.current
    void session.playMove(san).then(async (result) => {
      if (playId.current !== id) return
      if (result.lastResult === 'wrong') {
        setState(result)
        const nextStats = { ...localStats, misses: localStats.misses + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        setBusy(true)
        await wait(TRAINER_WRONG_REVERT_MS)
        if (playId.current !== id) return
        setState(await session.revertWrongMove())
        setBusy(false)
        return
      }
      showAccepted(result)
      if (result.failedRetry && result.lineComplete) {
        const nextStats = { ...localStats, failedRetries: localStats.failedRetries + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        return
      }
      persist()
      if (result.lineComplete) return
      setBusy(true)
      await wait(TRAINER_REPLY_DELAY_MS)
      if (playId.current !== id) return
      showAccepted(await session.playOpponentMoves())
      setBusy(false)
    })
  }

  function hintHandle() {
    if (!session || busy) return
    void session.hint().then((next) => {
      setState(next)
      const nextStats = { ...localStats, hints: localStats.hints + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
    })
  }

  function solveHandle() {
    if (!session || busy) return
    void session.solve().then((next) => {
      setState(next)
      const nextStats = { ...localStats, solves: localStats.solves + 1 }
      setLocalStats(nextStats)
      persist(nextStats)
    })
  }

  function nextCardHandle() {
    if (!session) return
    const id = ++playId.current
    setBusy(true)
    void session.nextChain().then(async (next) => {
      if (playId.current !== id) return
      showAccepted(next)
      await playOpponentIntro(session, id, () => playId.current !== id)
    })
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
            fen={state.fen}
            orientation={repertoire.color}
            movableColor={repertoire.color}
            locked={busy || state.lineComplete}
            lastMove={state.lastMove ?? undefined}
            hintSquares={state.hintSquares}
            solveMoves={state.solveMoves}
            failSquare={state.failSquare ?? undefined}
            successSquare={
              state.lineComplete && state.chainSans.length > 0 ? state.lastMove?.[1] : undefined
            }
            successTone={state.failedRetry ? 'gray' : 'green'}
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

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
