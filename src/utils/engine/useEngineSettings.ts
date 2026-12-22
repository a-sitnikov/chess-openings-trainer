import { useEffect, useState } from 'react'
import { loadEngineSettings, type EngineSettings } from './settings'

export function useEngineSettings(): EngineSettings | null {
  const [settings, setSettings] = useState<EngineSettings | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadEngineSettings().then((loaded) => {
      if (!cancelled) setSettings(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return settings
}
