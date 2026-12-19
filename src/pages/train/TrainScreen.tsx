import { useEffect, useMemo, useState } from 'react'
import { Button, Group, Paper, Stack, Text } from '@mantine/core'
import { Board } from '../../ui/Board'
import { getEngine } from '../../utils/engine/stockfish'
import { listUserPositions, startFen } from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import { TrainerSession } from '../../utils/trainer/session'
import { ensureCards, type SrsCard } from '../../utils/srs/schedule'
import type { TrainerStats } from '../../utils/storage/local'

export function TrainScreen({
  repertoire,
  cards,
  stats,
  onSave,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  stats: TrainerStats
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
}) {
  const engine = useMemo(() => getEngine(), [])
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
        engine,
        drillAllBranches: true,
      }),
  )
  const [state, setState] = useState(session.getState())
  const [localStats, setLocalStats] = useState(stats)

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
      <Paper p="md" withBorder>
        <Stack gap="sm">
          <Text fw={700} c={state.message === 'Wrong move' ? 'red' : undefined}>
            {state.message}
          </Text>
          <Text c="dimmed" size="sm">
            Rank {prepared[state.fenKey]?.rank ?? 0} · due left {state.dueLeft} · misses {localStats.misses}
          </Text>
          <Group gap="xs">
            <Button
              variant="default"
              disabled={state.lineComplete}
              onClick={hintHandle}
            >
              Hint
            </Button>
            <Button
              variant="default"
              disabled={state.lineComplete}
              onClick={solveHandle}
            >
              Solve
            </Button>
            <Button onClick={nextCardHandle}>
              Next card
            </Button>
          </Group>
        </Stack>
      </Paper>
    </div>
  )
}
