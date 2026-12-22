import { useEffect, useState } from 'react'
import { Group, NumberInput, Stack, Text, Title } from '@mantine/core'
import {
  loadEngineSettings,
  MAX_ENGINE_DEPTH,
  MAX_ENGINE_MOVES,
  MIN_ENGINE_DEPTH,
  MIN_ENGINE_MOVES,
  normalizeEngineSettings,
  saveEngineSettings,
  type EngineSettings,
} from 'src/utils/engine/settings'

export function EngineSettingsSection() {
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

  function persist(next: EngineSettings) {
    const normalized = normalizeEngineSettings(next)
    setSettings(normalized)
    void saveEngineSettings(normalized)
  }

  function depthHandle(value: string | number) {
    if (!settings || typeof value !== 'number') return
    persist({ ...settings, depth: value })
  }

  function movesHandle(value: string | number) {
    if (!settings || typeof value !== 'number') return
    persist({ ...settings, moves: value })
  }

  return (
    <Stack gap="sm">
      <Title order={2} size="h4">Engine</Title>
      {settings ? (
        <>
          <Group gap="xs" wrap="nowrap" align="center">
            <Text>Depth:</Text>
            <NumberInput
              aria-label="Depth"
              value={settings.depth}
              min={MIN_ENGINE_DEPTH}
              max={MAX_ENGINE_DEPTH}
              allowDecimal={false}
              allowNegative={false}
              w={88}
              onChange={depthHandle}
            />
          </Group>
          <Group gap="xs" wrap="nowrap" align="center">
            <Text>Moves:</Text>
            <NumberInput
              aria-label="Moves"
              value={settings.moves}
              min={MIN_ENGINE_MOVES}
              max={MAX_ENGINE_MOVES}
              allowDecimal={false}
              allowNegative={false}
              w={88}
              onChange={movesHandle}
            />
          </Group>
        </>
      ) : null}
    </Stack>
  )
}
