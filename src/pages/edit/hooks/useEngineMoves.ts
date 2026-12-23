import { useEffect, useMemo, useState } from 'react'
import { getEngine } from 'src/utils/engine/stockfish'
import type { EngineMove } from 'src/utils/engine/types'
import { useEngineSettings } from 'src/utils/engine/useEngineSettings'

export function useEngineMoves(fen: string): EngineMove[] {
  const engine = useMemo(() => getEngine(), [])
  const engineSettings = useEngineSettings()
  const [ranked, setRanked] = useState<{ fen: string; moves: EngineMove[] } | null>(null)

  useEffect(() => {
    if (!engineSettings) return
    const controller = new AbortController()

    void engine.rankMoves(fen, engineSettings.moves, engineSettings.depth).then((moves) => {
      if (!controller.signal.aborted) setRanked({ fen, moves })
    })

    return () => {
      controller.abort()
    }
  }, [engine, engineSettings, fen])

  return ranked?.fen === fen ? ranked.moves : []
}
