import { useEffect, useEffectEvent, useState } from 'react'
import { Center, Loader } from '@mantine/core'
import { Board } from 'src/ui/Board'
import { startFen } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import { TrainerSession } from 'src/utils/trainer/session'
import { ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import type { TrainerStats } from 'src/utils/storage/local'
import { TrainPanel } from './TrainPanel'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  stats: TrainerStats
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
  onEdit: (sans: string[]) => void
}

export function TrainScreen({
  repertoire,
  cards,
  stats,
  onSave,
  onEdit,
}: IProps) {
  const [startedAt] = useState(() => Date.now())
  const { chains, loading } = useChains(repertoire.id)
  const [session, setSession] = useState<TrainerSession | null>(null)
  const [state, setState] = useState<ReturnType<TrainerSession['getState']> | null>(null)
  const [localStats, setLocalStats] = useState(stats)

  const createSession = useEffectEvent(
    (loaded: Chain[]) =>
      new TrainerSession({
        repertoire,
        chains: loaded,
        cards: ensureCards(
          cards,
          loaded.map((chain) => chain.id),
          startedAt,
        ),
        now: () => Date.now(),
      }),
  )

  useEffect(() => {
    if (!chains) return
    let cancelled = false
    const next = createSession(chains)
    void next.start().then((started) => {
      if (cancelled) return
      setSession(next)
      setState(started)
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
      setState(result)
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
    void session.nextChain().then(setState)
  }

  function editHandle() {
    onEdit(state?.chainSans ?? [])
  }

  if (loading || !chains || !session || !state) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  return (
    <div className="layout">
      <Board
        fen={state.fen || startFen(repertoire)}
        orientation={repertoire.color}
        movableColor="both"
        lastMove={state.lastMove ?? undefined}
        hintSquares={state.hintSquares}
        solveMoves={state.solveMoves}
        successSquare={state.lineComplete && state.chainId ? state.lastMove?.[1] : undefined}
        viewOnly={state.lineComplete}
        onMove={moveHandle}
      />
      <TrainPanel
        repertoire={repertoire}
        sans={state.sans}
        message={state.message}
        lineComplete={state.lineComplete}
        dueLeft={state.dueLeft}
        misses={localStats.misses}
        onHint={hintHandle}
        onSolve={solveHandle}
        onNextCard={nextCardHandle}
        onEdit={editHandle}
      />
    </div>
  )
}
