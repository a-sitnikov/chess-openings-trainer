import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import {
  AppShell,
  Badge,
  Button,
  Card,
  Center,
  Container,
  Group,
  Loader,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Redirect, useLocation } from 'wouter'
import { Board } from './ui/Board'
import { MoveLine } from './ui/MoveLine'
import { SaveButton } from './ui/SaveButton'
import { NavLinks, TopNav } from './ui/TopNav'
import { pagePath, parsePagePath, type PageScreen } from './nav/routes'
import { arrowsForSans, lastMoveSquares, positionKey } from './chess/position'
import { ENGINE_NAME, getEngine } from './engine/stockfish'
import type { RankedMove } from './engine/types'
import { fetchMostPlayed, type ExplorerMove } from './explorer/lichess'
import {
  acceptedMoves,
  createRepertoire,
  findPath,
  isLineSaved,
  listUserPositions,
  opponentMoves,
  pruneUnreachable,
  saveFromStart,
  startFen,
} from './repertoire/tree'
import type { Repertoire } from './repertoire/types'
import { TrainerSession } from './trainer/session'
import { ensureCards, type SrsCard } from './srs/schedule'
import {
  loadCards,
  loadRepertoires,
  loadStats,
  saveCards,
  saveRepertoires,
  saveStats,
  type TrainerStats,
} from './storage/local'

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
            onDelete={(id) => {
              persist(repertoires.filter((item) => item.id !== id))
              if (page.id === id) setLocation('/')
            }}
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
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            onSave={(repertoire, cards) => {
              persist(
                repertoires.map((item) => (item.id === repertoire.id ? repertoire : item)),
                { ...cardsByRep, [repertoire.id]: cards },
              )
            }}
          />
        )}

        {ready && routeRepertoire && screen === 'train' && (
          <TrainScreen
            repertoire={routeRepertoire}
            cards={cardsByRep[routeRepertoire.id] ?? {}}
            stats={stats}
            onSave={(cards, nextStats) => {
              persist(repertoires, { ...cardsByRep, [routeRepertoire.id]: cards }, nextStats)
            }}
          />
        )}
        </Container>
      </AppShell.Main>
    </AppShell>
  )
}

export function ListScreen(props: {
  repertoires: Repertoire[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  name: string
  color: 'white' | 'black'
  startText: string
  onName: (value: string) => void
  onColor: (value: 'white' | 'black') => void
  onStart: (value: string) => void
  onCreate: () => void
  onOpen: (id: string, screen: Screen) => void
  onDelete: (id: string) => void
}) {
  const [pendingDelete, setPendingDelete] = useState<Repertoire | null>(null)

  return (
    <Stack>
      <Paper p="md" withBorder>
        <Group align="flex-end" wrap="wrap">
          <TextInput
            label="Name"
            value={props.name}
            onChange={(event) => props.onName(event.target.value)}
          />
          <Select
            label="Color"
            value={props.color}
            onChange={(value) => {
              if (value === 'white' || value === 'black') props.onColor(value)
            }}
            data={[
              { value: 'white', label: 'White' },
              { value: 'black', label: 'Black' },
            ]}
            allowDeselect={false}
          />
          <TextInput
            label="Start moves"
            value={props.startText}
            onChange={(event) => props.onStart(event.target.value)}
          />
          <Button onClick={props.onCreate}>Create repertoire</Button>
        </Group>
      </Paper>
      <Stack gap="sm">
        {props.repertoires.map((repertoire) => {
          const cards = Object.values(props.cardsByRep[repertoire.id] ?? {})
          const due = cards.filter((card) => card.dueAt <= Date.now()).length
          const fresh = cards.filter((card) => card.rank === 0).length
          return (
            <Card key={repertoire.id} withBorder padding="md">
              <Group justify="space-between" align="center" wrap="wrap">
                <div>
                  <Text fw={700}>{repertoire.name}</Text>
                  <Text c="dimmed" size="sm">
                    {repertoire.color} · due {due} · new {fresh}
                  </Text>
                </div>
                <Group gap="xs">
                  <Button variant="default" onClick={() => props.onOpen(repertoire.id, 'edit')}>
                    Edit
                  </Button>
                  <Button variant="default" onClick={() => props.onOpen(repertoire.id, 'view')}>
                    View
                  </Button>
                  <Button onClick={() => props.onOpen(repertoire.id, 'train')}>Train</Button>
                  <Button color="red" onClick={() => setPendingDelete(repertoire)}>
                    Delete
                  </Button>
                </Group>
              </Group>
            </Card>
          )
        })}
      </Stack>
      <Modal
        opened={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete repertoire"
      >
        <Stack>
          <Text>Delete {pendingDelete?.name}?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={() => {
                if (!pendingDelete) return
                props.onDelete(pendingDelete.id)
                setPendingDelete(null)
              }}
            >
              Delete repertoire
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}

function EditScreen({
  repertoire,
  cards,
  onSave,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  onSave: (repertoire: Repertoire, cards: Record<string, SrsCard>) => void
}) {
  const engine = useMemo(() => getEngine(), [])
  const [chess, setChess] = useState(() => new Chess(startFen(repertoire)))
  const [line, setLine] = useState<string[]>([])
  const [ply, setPly] = useState(0)
  const [rankedMoves, setRankedMoves] = useState<RankedMove[]>([])
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMove[]>([])
  const [explorerBusy, setExplorerBusy] = useState(true)
  const fen = chess.fen()
  const key = positionKey(fen)
  const sans = line.slice(0, ply)

  function showPly(nextLine: string[], nextPly: number) {
    const next = new Chess(startFen(repertoire))
    for (const san of nextLine.slice(0, nextPly)) next.move(san)
    setChess(next)
    setLine(nextLine)
    setPly(nextPly)
  }

  function playSan(san: string) {
    const nextLine = [...line.slice(0, ply), san]
    showPly(nextLine, nextLine.length)
  }

  function goBack() {
    if (ply === 0) return
    showPly(line, ply - 1)
  }

  function goForward() {
    if (ply >= line.length) return
    showPly(line, ply + 1)
  }

  useEffect(() => {
    let cancelled = false
    setExplorerBusy(true)
    setRankedMoves([])
    setExplorerMoves([])

    void engine.rankMoves(fen, 5).then((moves) => {
      if (!cancelled) setRankedMoves(moves)
    })

    void fetchMostPlayed(fen)
      .then((moves) => {
        if (!cancelled) setExplorerMoves(moves)
      })
      .catch(() => {
        if (!cancelled) setExplorerMoves([])
      })
      .finally(() => {
        if (!cancelled) setExplorerBusy(false)
      })

    return () => {
      cancelled = true
    }
  }, [engine, fen])

  return (
    <div className="layout">
      <Board
        fen={fen}
        orientation={repertoire.color}
        movableColor="both"
        onMove={playSan}
      />
      <Paper p="md" withBorder>
        <Stack gap="sm">
          <Text c="dimmed" size="sm">
            Start {repertoire.startSans.join(' ')} · {repertoire.color}
          </Text>
          <MoveLine sans={[...repertoire.startSans, ...sans]} />
          <Text c="dimmed" size="sm">
            Rank {cards[key]?.rank ?? '—'} · saved {acceptedMoves(repertoire, key).concat(opponentMoves(repertoire, key)).join(', ') || 'none'}
          </Text>
          <Text c="dimmed" size="sm">
            Best moves
          </Text>
          <Text c="dimmed" size="sm">
            {ENGINE_NAME}
          </Text>
          <Group gap="xs" mih={24}>
            {rankedMoves.map((move) => (
              <Button
                key={move.uci}
                size="compact-xs"
                radius="xl"
                variant="default"
                onClick={() => playSan(move.san)}
              >
                {move.rank}. {move.san} {move.evalText}
              </Button>
            ))}
          </Group>
          <Text c="dimmed" size="sm">
            Lichess
          </Text>
          <Group gap="xs">
            {explorerBusy ? (
              <Loader size="sm" aria-label="Loading Lichess moves" />
            ) : (
              explorerMoves.map((move) => (
                <Button
                  key={move.uci}
                  size="compact-xs"
                  radius="xl"
                  variant="default"
                  onClick={() => playSan(move.san)}
                >
                  {move.san} · {move.games}
                </Button>
              ))
            )}
          </Group>
          <Group gap="xs">
            <Button variant="default" onClick={goBack} disabled={ply === 0}>
              Back
            </Button>
            <Button variant="default" onClick={goForward} disabled={ply >= line.length}>
              Forward
            </Button>
            <SaveButton
              label="Add line"
              saved={isLineSaved(repertoire, sans)}
              onSave={() => {
                saveFromStart(repertoire, sans)
                pruneUnreachable(repertoire)
                const nextCards = ensureCards(cards, listUserPositions(repertoire), Date.now())
                onSave({ ...repertoire }, nextCards)
              }}
            />
            <Button
              variant="default"
              onClick={() => {
                showPly([], 0)
              }}
            >
              Reset
            </Button>
          </Group>
        </Stack>
      </Paper>
    </div>
  )
}

function ViewScreen({
  repertoire,
  cards,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
}) {
  const positions = listUserPositions(repertoire)
  const [now] = useState(() => Date.now())

  if (positions.length === 0) {
    return (
      <Paper p="md" withBorder>
        <Text c="dimmed">No saved positions yet.</Text>
      </Paper>
    )
  }

  return (
    <Stack>
      <Text c="dimmed">
        {repertoire.name} · {positions.length} positions
      </Text>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 3, lg: 4 }} spacing="md">
        {positions.map((key) => {
          const node = repertoire.nodes[key]
          const card = cards[key]
          const path = findPath(repertoire, key) ?? []
          const lineSans = [...repertoire.startSans, ...path]
          const due = !card || card.dueAt <= now
          return (
            <Card key={key} withBorder padding="sm">
              <Stack gap="xs">
                <Board
                  fen={node?.fen ?? startFen(repertoire)}
                  orientation={repertoire.color}
                  viewOnly
                  mini
                  lastMove={lastMoveSquares(lineSans)}
                  arrows={arrowsForSans(node?.fen ?? startFen(repertoire), acceptedMoves(repertoire, key))}
                />
                {lineSans.length > 0 ? (
                  <MoveLine sans={lineSans} lastCount={6} />
                ) : (
                  <Text c="dimmed" size="sm">
                    Start
                  </Text>
                )}
                <Group gap={6}>
                  {acceptedMoves(repertoire, key).map((san) => (
                    <Badge
                      key={san}
                      className="accepted-move"
                      variant="default"
                      size="lg"
                      radius="xl"
                      tt="none"
                      fw={500}
                    >
                      {san}
                    </Badge>
                  ))}
                </Group>
                <Text c="dimmed" size="sm">
                  rank {card?.rank ?? 0} · ease {card?.ease ?? 2.5} · reps {card?.reps ?? 0} · lapses{' '}
                  {card?.lapses ?? 0} · {due ? 'due' : 'later'}
                </Text>
              </Stack>
            </Card>
          )
        })}
      </SimpleGrid>
    </Stack>
  )
}

export function TrainScreen({
  repertoire,
  cards,
  stats,
  onSave,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  stats: TrainerStats
  onSave: (cards: Record<string, SrsCard>, stats: TrainerStats) => void
}) {
  const engine = useMemo(() => getEngine(), [])
  const [startedAt] = useState(() => Date.now())
  const prepared = useMemo(
    () => ensureCards(cards, listUserPositions(repertoire), startedAt),
    [cards, repertoire, startedAt],
  )
  const [session] = useState(
    () =>
      new TrainerSession({
        repertoire,
        cards: prepared,
        now: () => Date.now(),
        engine,
        drillAllBranches: true,
      }),
  )
  const [state, setState] = useState(session.getState())
  const [localStats, setLocalStats] = useState(stats)

  useEffect(() => {
    void session.start().then(setState)
  }, [session])

  function persist(nextStats = localStats) {
    onSave(session.getCards(), nextStats)
  }

  async function afterCorrect(nextStats = localStats) {
    const current = session.getState()
    if (current.lineComplete) {
      setState(current)
      persist(nextStats)
      return
    }
    const continued = await session.continueLine()
    setState(continued)
    persist(nextStats)
  }

  return (
    <div className="layout">
      <Board
        fen={state.fen || startFen(repertoire)}
        orientation={repertoire.color}
        movableColor={repertoire.color}
        lastMove={state.lastMove ?? undefined}
        hintSquares={state.hintSquares}
        solveMoves={state.solveMoves}
        successSquare={state.lineComplete ? state.lastMove?.[1] : undefined}
        viewOnly={state.lineComplete}
        onMove={(san) => {
          const result = session.playUserMove(san)
          setState(result)
          if (result.lastResult === 'wrong') {
            const nextStats = { ...localStats, misses: localStats.misses + 1 }
            setLocalStats(nextStats)
            persist(nextStats)
            return
          }
          if (result.failedRetry) {
            const nextStats = { ...localStats, failedRetries: localStats.failedRetries + 1 }
            setLocalStats(nextStats)
            persist(nextStats)
            void afterCorrect(nextStats)
            return
          }
          void afterCorrect()
        }}
      />
      <Paper p="md" withBorder>
        <Stack gap="sm">
          <Text fw={700} c={state.message === 'Wrong move' ? 'red' : undefined}>
            {state.message}
          </Text>
          <Text c="dimmed" size="sm">
            Rank {prepared[state.fenKey]?.rank ?? 0} · due left {state.dueLeft} · misses {localStats.misses}
          </Text>
          <Group gap="xs">
            <Button
              variant="default"
              disabled={state.lineComplete}
              onClick={() => {
                const next = session.hint()
                setState(next)
                const nextStats = { ...localStats, hints: localStats.hints + 1 }
                setLocalStats(nextStats)
                persist(nextStats)
              }}
            >
              Hint
            </Button>
            <Button
              variant="default"
              disabled={state.lineComplete}
              onClick={() => {
                const next = session.solve()
                setState(next)
                const nextStats = { ...localStats, solves: localStats.solves + 1 }
                setLocalStats(nextStats)
                persist(nextStats)
              }}
            >
              Solve
            </Button>
            <Button
              onClick={() => {
                void session.nextBranch().then(setState)
              }}
            >
              Next card
            </Button>
          </Group>
        </Stack>
      </Paper>
    </div>
  )
}
