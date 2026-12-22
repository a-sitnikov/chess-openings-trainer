import { useEffect, useState } from 'react'
import { isAbortError } from 'src/utils/error'
import { fetchMostPlayed, type ExplorerMove } from 'src/utils/explorer/lichess'

export function useMostPlayed(fen: string): {
  explorerMoves: ExplorerMove[]
  explorerBusy: boolean
} {
  const [result, setResult] = useState<{ fen: string; moves: ExplorerMove[] } | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    void fetchMostPlayed(fen, controller.signal)
      .then((moves) => {
        if (!controller.signal.aborted) setResult({ fen, moves })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAbortError(error)) return
        setResult({ fen, moves: [] })
      })

    return () => {
      controller.abort()
    }
  }, [fen])

  const current = result?.fen === fen ? result : null

  return { explorerMoves: current?.moves ?? [], explorerBusy: !current }
}
