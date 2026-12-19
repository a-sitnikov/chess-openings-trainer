import { useEffect, useState } from 'react'
import { Center, Loader } from '@mantine/core'
import { Board } from '../../ui/Board'
import { listUserPositions, startFen } from '../../utils/repertoire/tree'
import type { RepertoireMeta } from '../../utils/repertoire/types'
import { useRepertoireTree } from '../../utils/repertoire/useRepertoireTree'
import { TrainerSession } from '../../utils/trainer/session'
import { ensureCards, type SrsCard } from '../../utils/srs/schedule'
import type { TrainerStats } from '../../utils/storage/local'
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
  const { tree, loading } = useRepertoireTree(repertoire.id)
  const [session, setSession] = useState<TrainerSession | null>(null)
  const [state, setState] = useState<ReturnType<TrainerSession['getState']> | null>(null)
  const [localStats, setLocalStats] = useState(stats)
  const showMoves = Boolean(
    state && state.opponentChoices.length > 0 && state.message !== 'Wrong move',
  )

  useEffect(() => {
    if (!tree) return
    const prepared = ensureCards(cards, listUserPositions(tree), startedAt)
    const next = new TrainerSession({
      repertoire: tree,
      cards: prepared,
      now: () => Date.now(),
      drillAllBranches: true,
    })
    setSession(next)
    void next.start().then(setState)
  }, [tree, repertoire.id, startedAt])

  function persist(nextStats = localStats) {
    if (!session) return
    onSave(session.getCards(), nextStats)
  }

  async function afterCorrect(nextStats = localStats) {
    if (!session) return
    const current = session.getState()
    if (current.lineComplete) {
      setState(current)
      persist(nextStats)
      return
    }
    await new Promise((resolve) => {
      window.setTimeout(resolve, 1200)
    })
    const continued = await session.continueLine()
    setState(continued)
    persist(nextStats)
  }

  function moveHandle(san: string) {
    if (!session) return
    void session.playUserMove(san).then((result) => {
      setState(result)
      if (result.lastResult === 'wrong') {
        const nextStats = { ...localStats, misses: localStats.misses + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        return
      }
      if (result.failedRetry) {
        const nextStats = { ...localStats, failedRetries: localStats.failedRetries + 1 }
        setLocalStats(nextStats)
        persist(nextStats)
        void afterCorrect(nextStats)
        return
      }
      void afterCorrect()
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
    void session.nextBranch().then(setState)
  }

  function editHandle() {
    onEdit(state?.sans ?? [])
  }

  if (loading || !tree || !session || !state) {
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
        movableColor={repertoire.color}
        lastMove={state.lastMove ?? undefined}
        hintSquares={state.hintSquares}
        solveMoves={state.solveMoves}
        successSquare={state.lineComplete ? state.lastMove?.[1] : undefined}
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
        opponentChoices={showMoves ? state.opponentChoices : []}
        onHint={hintHandle}
        onSolve={solveHandle}
        onNextCard={nextCardHandle}
        onEdit={editHandle}
      />
    </div>
  )
}
