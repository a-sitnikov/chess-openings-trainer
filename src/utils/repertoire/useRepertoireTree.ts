import { useEffect, useState } from 'react'
import { loadRepertoireTree } from '../storage/local'
import type { Repertoire } from './types'

export function useRepertoireTree(id: string): {
  tree: Repertoire | null
  setTree: (tree: Repertoire | null) => void
  loading: boolean
} {
  const [tree, setTree] = useState<Repertoire | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void loadRepertoireTree(id).then((loaded) => {
      if (cancelled) return
      setTree(loaded ?? null)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  return { tree, setTree, loading }
}
