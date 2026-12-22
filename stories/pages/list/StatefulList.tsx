import { useState } from 'react'
import { AppShell, Container } from '@mantine/core'
import { Router } from 'wouter'
import { ListScreen } from 'src/pages/list/ListScreen'
import { TopNav } from 'src/ui/TopNav'
import {
  QUEENS_GAMBIT,
  QUEENS_GAMBIT_CARDS,
  SICILIAN,
  SICILIAN_CARDS,
} from './repertoireStoryData'

export function StatefulList() {
  const [repertoires, setRepertoires] = useState([QUEENS_GAMBIT, SICILIAN])

  function deleteHandle(id: string) {
    setRepertoires((current) => current.filter((item) => item.id !== id))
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
            <ListScreen
              repertoires={repertoires}
              cardsByRep={{
                [QUEENS_GAMBIT.id]: QUEENS_GAMBIT_CARDS,
                [SICILIAN.id]: SICILIAN_CARDS,
              }}
              onOpen={() => undefined}
              onDelete={deleteHandle}
            />
          </Container>
        </AppShell.Main>
      </AppShell>
    </Router>
  )
}
