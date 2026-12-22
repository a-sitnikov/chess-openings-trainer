import { useEffect, useState } from 'react'
import { AppShell, Center, Container, Loader } from '@mantine/core'
import { Router } from 'wouter'
import { ViewScreen } from 'src/pages/view/ViewScreen'
import { TopNav } from 'src/ui/TopNav'
import { putChain } from 'src/utils/storage/local'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'
import { VIEW_CARDS, VIEW_CHAINS } from './viewStoryData'

export function StatefulView() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      for (const chain of VIEW_CHAINS) {
        await putChain(chain)
      }
      if (!controller.signal.aborted) setReady(true)
    })()
    return () => controller.abort()
  }, [])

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
            <ViewScreen
              repertoire={QUEENS_GAMBIT}
              cards={VIEW_CARDS}
              onEdit={() => undefined}
              onTrain={() => undefined}
              onDelete={() => undefined}
            />
          </Container>
        </AppShell.Main>
      </AppShell>
    </Router>
  )
}
