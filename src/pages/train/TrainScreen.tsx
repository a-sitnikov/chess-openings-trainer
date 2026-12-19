import { useEffect, useMemo, useState } from 'react'
import { Board } from '../../ui/Board'
import { listUserPositions, startFen } from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import { TrainerSession } from '../../utils/trainer/session'
import { ensureCards, type SrsCard } from '../../utils/srs/schedule'
import type { TrainerStats } from '../../utils/storage/local'
import { TrainPanel } from './TrainPanel'

interface IProps {
  repertoire: Repertoire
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
  const prepared = useMemo(
    () => ensureCards(cards, listUserPositions(repertoire), startedAt),
    [cards, repertoire, startedAt],
  )
  const [session] = useState(
    () =>
      new TrainerSession({
        repertoire,
        cards: prepared,
        now: () => Date.now(),
        drillAllBranches: true,
      }),
  )
  const [state, setState] = useState(session.getState())
  const [localStats, setLocalStats] = useState(stats)
  const showMoves = state.opponentChoices.length > 0 && state.message !== 'Wrong move'

  useEffect(() => {
    void session.start().then(setState)
  }, [session])

  function persist(nextStats = localStats) {
    onSave(session.getCards(), nextStats)
  }

  async function afterCorrect(nextStats = localStats) {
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
    const result = session.playUserMove(san)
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
  }

  function hintHandle() {
    const next = session.hint()
    setState(next)
    const nextStats = { ...localStats, hints: localStats.hints + 1 }
    setLocalStats(nextStats)
    persist(nextStats)
  }

  function solveHandle() {
    const next = session.solve()
    setState(next)
    const nextStats = { ...localStats, solves: localStats.solves + 1 }
    setLocalStats(nextStats)
    persist(nextStats)
  }

  function nextCardHandle() {
    void session.nextBranch().then(setState)
  }

  function editHandle() {
    onEdit(state.sans)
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
