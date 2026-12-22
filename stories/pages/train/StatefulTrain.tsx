import { useEffect, useState } from 'react'
import { AppShell, Center, Container, Loader } from '@mantine/core'
import { Router } from 'wouter'
import { TrainScreen } from 'src/pages/train/TrainScreen'
import { TopNav } from 'src/ui/TopNav'
import type { SrsCard } from 'src/utils/srs/schedule'
import { putChain, type TrainerStats } from 'src/utils/storage/local'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'
import { TRAIN_CARDS, TRAIN_CHAINS, TRAIN_STATS } from './trainStoryData'

export function StatefulTrain() {
  const [ready, setReady] = useState(false)
  const [cards, setCards] = useState(TRAIN_CARDS)
  const [stats, setStats] = useState<TrainerStats>(TRAIN_STATS)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      for (const chain of TRAIN_CHAINS) {
        await putChain(chain)
      }
      if (!controller.signal.aborted) setReady(true)
    })()
    return () => controller.abort()
  }, [])

  function saveHandle(nextCards: Record<string, SrsCard>, nextStats: TrainerStats) {
    setCards(nextCards)
    setStats(nextStats)
  }

  if (!ready) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  return (
    <Router>
      <AppShell header={{ height: 60 }} padding="md">
        <AppShell.Header>
          <Container size={1280} h="100%" px="md">
            <TopNav />
          </Container>
        </AppShell.Header>
        <AppShell.Main>
          <Container size={1280} px={0}>
            <TrainScreen
              repertoire={QUEENS_GAMBIT}
              cards={cards}
              stats={stats}
              onSave={saveHandle}
              onEdit={() => undefined}
            />
          </Container>
        </AppShell.Main>
      </AppShell>
    </Router>
  )
}
