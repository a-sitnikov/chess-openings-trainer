import { useEffect, useState } from 'react'
import { isAbortError } from '../../../utils/error'
import { fetchMostPlayed, type ExplorerMove } from '../../../utils/explorer/lichess'

export function useMostPlayed(fen: string): {
  explorerMoves: ExplorerMove[]
  explorerBusy: boolean
} {
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMove[]>([])
  const [explorerBusy, setExplorerBusy] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    setExplorerBusy(true)
    setExplorerMoves([])

    void fetchMostPlayed(fen, controller.signal)
      .then((moves) => {
        if (!controller.signal.aborted) setExplorerMoves(moves)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAbortError(error)) return
        setExplorerMoves([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setExplorerBusy(false)
      })

    return () => {
      controller.abort()
    }
  }, [fen])

  return { explorerMoves, explorerBusy }
}
