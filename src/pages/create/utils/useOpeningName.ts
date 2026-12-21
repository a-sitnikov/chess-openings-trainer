import { useEffect, useState } from 'react'
import { isAbortError } from 'src/utils/error'
import { fetchOpeningName } from 'src/utils/explorer/openingName'

export function useOpeningName(fen: string, enabled: boolean): string | null {
  const [result, setResult] = useState<{ fen: string; name: string | null } | null>(null)

  useEffect(() => {
    if (!enabled) return

    const controller = new AbortController()

    void fetchOpeningName(fen, controller.signal)
      .then((name) => {
        if (!controller.signal.aborted) setResult({ fen, name })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAbortError(error)) return
        setResult({ fen, name: null })
      })

    return () => {
      controller.abort()
    }
  }, [enabled, fen])

  if (!enabled || result?.fen !== fen) return null
  return result.name
}
