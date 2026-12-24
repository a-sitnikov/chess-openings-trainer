import { useEffect, useState } from 'react'
import { positionKey } from 'src/utils/chess/position'
import { isAbortError } from 'src/utils/error'
import { fetchMostPlayed } from 'src/utils/explorer/lichess'
import type { OpponentMostPlayedMove } from 'src/utils/repertoire/chainTree'

const EMPTY_MOST_PLAYED: Record<string, OpponentMostPlayedMove[]> = {}

export function useOpponentMostPlayed(
  fens: string[],
): Record<string, OpponentMostPlayedMove[]> {
  const fenKey = fens.join('\n')
  const [result, setResult] = useState<{
    key: string
    moves: Record<string, OpponentMostPlayedMove[]>
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const list = fenKey ? fenKey.split('\n') : []

    void Promise.all(
      list.map(async (fen) => {
        try {
          const moves = await fetchMostPlayed(fen, controller.signal)
          return [
            positionKey(fen),
            moves.map((move) => ({ san: move.san, games: move.games })),
          ] as const
        } catch (error: unknown) {
          if (controller.signal.aborted || isAbortError(error)) throw error
          return [positionKey(fen), []] as const
        }
      }),
    )
      .then((entries) => {
        if (!controller.signal.aborted) {
          setResult({ key: fenKey, moves: Object.fromEntries(entries) })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return
      })

    return () => {
      controller.abort()
    }
  }, [fenKey])

  return result?.key === fenKey ? result.moves : EMPTY_MOST_PLAYED
}
