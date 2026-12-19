import { useEffect, useState } from 'react'
import {
  AppShell,
  Center,
  Container,
  Loader,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Redirect, useLocation, useSearch } from 'wouter'
import { NavLinks, TopNav } from './ui/TopNav'
import { pagePath, pageTitle, parseEditLine, parsePagePath, type PageScreen } from './utils/nav/routes'
import { EditScreen } from './pages/edit/EditScreen'
import { ListScreen } from './pages/list/ListScreen'
import { TrainScreen } from './pages/train/TrainScreen'
import { ViewScreen } from './pages/view/ViewScreen'
import { createRepertoire, listUserPositions, pruneUnreachable } from './utils/repertoire/tree'
import type { Repertoire } from './utils/repertoire/types'
import type { SrsCard } from './utils/srs/schedule'
import {
  loadCards,
  loadRepertoires,
  loadStats,
  saveCards,
  saveRepertoires,
  saveStats,
  type TrainerStats,
} from './utils/storage/local'

type Screen = PageScreen

function parseStart(text: string): string[] {
  return text
    .replace(/\d+\./g, ' ')
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [repertoires, setRepertoires] = useState<Repertoire[]>([])
  const [cardsByRep, setCardsByRep] = useState<Record<string, Record<string, SrsCard>>>({})
  const [stats, setStats] = useState<TrainerStats>({
    misses: 0,
    failedRetries: 0,
    solves: 0,
    hints: 0,
  })
  const [location, setLocation] = useLocation()
  const search = useSearch()
  const [name, setName] = useState("Queen's Gambit")
  const [color, setColor] = useState<'white' | 'black'>('white')
  const [startText, setStartText] = useState('d4 d5 c4')
  const [navOpened, { toggle: toggleNav, close: closeNav }] = useDisclosure()

  const page = parsePagePath(location)
  const screen = page.screen
  const routeRepertoire = page.id
    ? (repertoires.find((item) => item.id === page.id) ?? null)
    : null
  const active = routeRepertoire ?? repertoires[0] ?? null

  useEffect(() => {
    document.title = pageTitle(screen)
  }, [screen])

  useEffect(() => {
    void (async () => {
      const loaded = await loadRepertoires()
      for (const repertoire of loaded) pruneUnreachable(repertoire)
      const loadedCards = await loadCards()
      const nextCards: Record<string, Record<string, SrsCard>> = {}
      for (const repertoire of loaded) {
        const keep = new Set(listUserPositions(repertoire))
        const cards = loadedCards[repertoire.id] ?? {}
        nextCards[repertoire.id] = Object.fromEntries(
          Object.entries(cards).filter(([key]) => keep.has(key)),
        )
      }
      setRepertoires(loaded)
      setCardsByRep(nextCards)
      setStats(await loadStats())
      setReady(true)
    })()
  }, [])

  useEffect(() => {
    if (!ready) return
    void saveRepertoires(repertoires)
    void saveCards(cardsByRep)
  }, [ready, repertoires, cardsByRep])

  function persist(nextReps: Repertoire[], nextCards = cardsByRep, nextStats = stats) {
    setRepertoires(nextReps)
    setCardsByRep(nextCards)
    setStats(nextStats)
    void saveRepertoires(nextReps)
    void saveCards(nextCards)
    void saveStats(nextStats)
  }

  function open(id: string, next: Screen) {
    setLocation(pagePath(next, id))
  }

  function createNew() {
    const repertoire = createRepertoire({
      name,
      color,
      startSans: parseStart(startText),
    })
    persist([repertoire, ...repertoires])
    open(repertoire.id, 'edit')
  }

  function deleteHandle(id: string) {
    persist(repertoires.filter((item) => item.id !== id))
    if (page.id === id) setLocation('/')
  }

  function editSaveHandle(repertoire: Repertoire, nextCards: Record<string, SrsCard>) {
    persist(
      repertoires.map((item) => (item.id === repertoire.id ? repertoire : item)),
      { ...cardsByRep, [repertoire.id]: nextCards },
    )
  }

  function trainSaveHandle(nextCards: Record<string, SrsCard>, nextStats: TrainerStats) {
    if (!routeRepertoire) return
    persist(repertoires, { ...cardsByRep, [routeRepertoire.id]: nextCards }, nextStats)
  }

  function trainEditHandle(sans: string[]) {
    if (!routeRepertoire) return
    setLocation(pagePath('edit', routeRepertoire.id, sans))
  }

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 260,
        breakpoint: 'sm',
        collapsed: { desktop: true, mobile: !navOpened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Container size={1280} h="100%" px="md">
          <TopNav
            screen={screen}
            repertoireId={page.id ?? active?.id ?? null}
            navOpened={navOpened}
            onToggleNav={toggleNav}
          />
        </Container>
      </AppShell.Header>
      <AppShell.Navbar p="md">
        <NavLinks
          screen={screen}
          repertoireId={page.id ?? active?.id ?? null}
          onNavigate={closeNav}
        />
      </AppShell.Navbar>
      <AppShell.Main>
        <Container size={1280} px={0}>
        {!ready && (
          <Center py="xl">
            <Loader aria-label="Loading saved data" />
          </Center>
        )}

        {ready && location !== '/' && screen === 'list' && <Redirect to="/" />}

        {ready && page.id && !routeRepertoire && <Redirect to="/" />}

        {ready && location.startsWith('/create/') && page.id && routeRepertoire && (
          <Redirect to={pagePath('edit', page.id)} />
        )}

        {ready && screen === 'list' && location === '/' && (
          <ListScreen
            repertoires={repertoires}
            cardsByRep={cardsByRep}
            name={name}
            color={color}
            startText={startText}
            onName={setName}
            onColor={setColor}
            onStart={setStartText}
            onCreate={createNew}
            onOpen={open}
            onDelete={deleteHandle}
          />
        )}

        {ready && routeRepertoire && screen === 'view' && (
          <ViewScreen
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
          />
        )}

        {ready && routeRepertoire && screen === 'edit' && (
          <EditScreen
            key={`${routeRepertoire.id}:${search}`}
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            initialSans={parseEditLine(search)}
            onSave={editSaveHandle}
          />
        )}

        {ready && routeRepertoire && screen === 'train' && (
          <TrainScreen
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            stats={stats}
            onSave={trainSaveHandle}
            onEdit={trainEditHandle}
          />
        )}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
