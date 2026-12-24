import { useEffect, useState } from 'react'
import {
  AppShell,
  Center,
  Container,
  Loader,
} from '@mantine/core'
import { Redirect, useLocation, useSearch } from 'wouter'
import { ReloadPrompt } from './ui/ReloadPrompt'
import { TopNav } from './ui/TopNav'
import {
  hasLine,
  pagePath,
  pageTitle,
  parseLine,
  parsePagePath,
  type PageScreen,
} from './utils/nav/routes'
import { CreateScreen } from './pages/create/CreateScreen'
import { EditScreen } from './pages/edit/EditScreen'
import { ImportScreen } from './pages/import/ImportScreen'
import { ListScreen } from './pages/list/ListScreen'
import { SettingsScreen } from './pages/settings/SettingsScreen'
import { TrainScreen } from './pages/train/TrainScreen'
import { ViewScreen } from './pages/view/ViewScreen'
import { applyImport, type ImportSelection } from './utils/import/apply'
import { completeCloudSyncConnect } from './utils/sync/providers'
import type { ImportPayload } from './utils/import/parse'
import { createRepertoire } from './utils/repertoire/chains'
import type { CreateRepertoireInput, RepertoireMeta } from './utils/repertoire/types'
import type { SrsCard } from './utils/srs/schedule'
import {
  deleteRepertoire,
  getRepertoire,
  listRepertoires,
  loadCards,
  loadStats,
  putRepertoire,
  saveCards,
  saveStats,
  type TrainerStats,
} from './utils/storage/local'

type Screen = PageScreen

export default function App() {
  const [ready, setReady] = useState(false)
  const [repertoires, setRepertoires] = useState<RepertoireMeta[]>([])
  const [cardsByRep, setCardsByRep] = useState<Record<string, Record<string, SrsCard>>>({})
  const [stats, setStats] = useState<TrainerStats>({
    misses: 0,
    failedRetries: 0,
    solves: 0,
    hints: 0,
  })
  const [importPayload, setImportPayload] = useState<ImportPayload | null>(null)
  const [location, setLocation] = useLocation()
  const search = useSearch()
  const line = parseLine(search)

  const page = parsePagePath(location)
  const screen = page.screen
  const routeRepertoire = page.id
    ? (repertoires.find((item) => item.id === page.id) ?? null)
    : null

  useEffect(() => {
    document.title = pageTitle(screen)
  }, [screen])

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        if (await completeCloudSyncConnect(controller.signal)) {
          setLocation(pagePath('settings'))
        }
      } catch {
        // Keep the app usable if the OAuth return cannot be completed.
      }
      setRepertoires(await listRepertoires())
      setCardsByRep(await loadCards())
      setStats(await loadStats())
      setReady(true)
    })()
    return () => controller.abort()
  }, [setLocation])

  useEffect(() => {
    if (!ready) return
    void saveCards(cardsByRep)
  }, [ready, cardsByRep])

  function persistCards(nextCards = cardsByRep, nextStats = stats) {
    setCardsByRep(nextCards)
    setStats(nextStats)
    void saveCards(nextCards)
    void saveStats(nextStats)
  }

  function open(id: string, next: Screen) {
    setLocation(pagePath(next, id))
  }

  function createSaveHandle(input: CreateRepertoireInput) {
    const repertoire = createRepertoire(input)
    void putRepertoire(repertoire)
    setRepertoires([repertoire, ...repertoires])
    setLocation(pagePath('edit', repertoire.id))
  }

  function createCancelHandle() {
    setLocation(pagePath('list'))
  }

  function deleteHandle(id: string) {
    void deleteRepertoire(id)
    setRepertoires(repertoires.filter((item) => item.id !== id))
    const nextCards = { ...cardsByRep }
    delete nextCards[id]
    persistCards(nextCards)
    if (page.id === id) setLocation('/')
  }

  function editSaveHandle(nextRepertoire: RepertoireMeta, nextCards: Record<string, SrsCard>) {
    if (!routeRepertoire) return
    void persistRepertoire(nextRepertoire)
    persistCards({ ...cardsByRep, [routeRepertoire.id]: nextCards })
  }

  async function persistRepertoire(nextRepertoire: RepertoireMeta) {
    await putRepertoire(nextRepertoire)
    const stored = (await getRepertoire(nextRepertoire.id)) ?? nextRepertoire
    setRepertoires((current) =>
      current.map((item) => (item.id === stored.id ? stored : item)),
    )
  }

  function trainSaveHandle(nextCards: Record<string, SrsCard>, nextStats: TrainerStats) {
    if (!routeRepertoire) return
    persistCards({ ...cardsByRep, [routeRepertoire.id]: nextCards }, nextStats)
  }

  function trainEditHandle(sans: string[]) {
    if (!routeRepertoire) return
    setLocation(pagePath('edit', routeRepertoire.id, sans))
  }

  function viewEditHandle(sans: string[]) {
    if (!routeRepertoire) return
    setLocation(
      sans.length === 0
        ? `${pagePath('edit', routeRepertoire.id)}?line=`
        : pagePath('edit', routeRepertoire.id, sans),
    )
  }

  function viewTrainHandle(sans: string[]) {
    if (!routeRepertoire) return
    setLocation(pagePath('train', routeRepertoire.id, sans))
  }

  function viewDeleteHandle(sans: string) {
    if (!routeRepertoire) return
    const current = cardsByRep[routeRepertoire.id] ?? {}
    const next = { ...current }
    delete next[sans]
    persistCards({ ...cardsByRep, [routeRepertoire.id]: next })
    void persistRepertoire(routeRepertoire)
  }

  function importReadyHandle(payload: ImportPayload) {
    setImportPayload(payload)
    setLocation(pagePath('import'))
  }

  async function importApplyHandle(selection: ImportSelection) {
    if (!importPayload) return
    await applyImport(importPayload, selection)
    setRepertoires(await listRepertoires())
    setCardsByRep(await loadCards())
    setStats(await loadStats())
    setImportPayload(null)
    setLocation('/')
  }

  function importCancelHandle() {
    setImportPayload(null)
    setLocation(pagePath('settings'))
  }

  async function syncedHandle() {
    setRepertoires(await listRepertoires())
    setCardsByRep(await loadCards())
    setStats(await loadStats())
  }

  return (
    <AppShell
      header={{ height: 60 }}
      padding="md"
    >
      <ReloadPrompt />
      <AppShell.Header>
        <Container size={1280} h="100%" px="md">
          <TopNav />
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container size={1280} px={0}>
        {!ready && (
          <Center py="xl">
            <Loader aria-label="Loading saved data" />
          </Center>
        )}

        {ready && location !== '/' && screen === 'list' && <Redirect to="/" />}

        {ready && page.id && !routeRepertoire && <Redirect to="/" />}

        {ready && screen === 'list' && location === '/' && (
          <ListScreen
            repertoires={repertoires}
            cardsByRep={cardsByRep}
            onOpen={open}
            onDelete={deleteHandle}
          />
        )}

        {ready && screen === 'create' && (
          <CreateScreen onSave={createSaveHandle} onCancel={createCancelHandle} />
        )}

        {ready && screen === 'settings' && (
          <SettingsScreen onImportReady={importReadyHandle} onSynced={syncedHandle} />
        )}

        {ready && screen === 'import' && !importPayload && <Redirect to="/settings" />}

        {ready && screen === 'import' && importPayload && (
          <ImportScreen
            payload={importPayload}
            repertoires={repertoires}
            cardsByRep={cardsByRep}
            onImport={importApplyHandle}
            onCancel={importCancelHandle}
          />
        )}

        {ready && routeRepertoire && screen === 'view' && (
          <ViewScreen
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            onEdit={viewEditHandle}
            onTrain={viewTrainHandle}
            onDelete={viewDeleteHandle}
          />
        )}

        {ready && routeRepertoire && screen === 'edit' && (
          <EditScreen
            key={`${routeRepertoire.id}:${search}`}
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            initialSans={line}
            startAtRoot={hasLine(search) && line.length === 0}
            onSave={editSaveHandle}
          />
        )}

        {ready && routeRepertoire && screen === 'train' && (
          <TrainScreen
            key={`${routeRepertoire.id}:${search}`}
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            stats={stats}
            initialSans={line}
            onSave={trainSaveHandle}
            onEdit={trainEditHandle}
          />
        )}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}
