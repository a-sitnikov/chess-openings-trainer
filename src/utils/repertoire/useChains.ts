import { useEffect, useState } from 'react'
import { listChains } from '../storage/local'
import type { Chain } from './types'

export function useChains(id: string): {
  chains: Chain[] | null
  setChains: (chains: Chain[] | null) => void
  loading: boolean
} {
  const [chains, setChains] = useState<Chain[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listChains(id).then((loaded) => {
      if (cancelled) return
      setChains(loaded)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  return { chains, setChains, loading }
}
