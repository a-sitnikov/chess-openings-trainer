import { useEffect, useState } from 'react'
import { listChains } from '../storage/local'
import type { Chain } from './types'

export function useChains(id: string): {
  chains: Chain[] | null
  setChains: (chains: Chain[] | null) => void
  loading: boolean
} {
  const [loaded, setLoaded] = useState<{ id: string; chains: Chain[] | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    void listChains(id).then((chains) => {
      if (!cancelled) setLoaded({ id, chains })
    })
    return () => {
      cancelled = true
    }
  }, [id])

  const current = loaded?.id === id ? loaded : null

  return {
    chains: current?.chains ?? null,
    setChains: (chains) => setLoaded({ id, chains }),
    loading: !current,
  }
}
