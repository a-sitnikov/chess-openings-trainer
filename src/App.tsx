import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { Redirect, useLocation } from 'wouter'
import { Board } from './ui/Board'
import { MoveLine } from './ui/MoveLine'
import { SaveButton } from './ui/SaveButton'
import { TopNav } from './ui/TopNav'
import { pagePath, parsePagePath, type PageScreen } from './nav/routes'
import { arrowsForSans, positionKey } from './chess/position'
import { getEngine } from './engine/stockfish'
import type { RankedMove } from './engine/types'
import { fetchMostPlayed, type ExplorerMove } from './explorer/lichess'
import {
  acceptedMoves,
  createRepertoire,
  findPath,
  listUserPositions,
  opponentMoves,
  pruneUnreachable,
  saveFromStart,
  startFen,
} from './repertoire/tree'
import type { Repertoire } from './repertoire/types'
import { CreateSession, type OpponentSource } from './create/session'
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

function Spinner({ label }: { label: string }) {
  return <span className="spinner" role="status" aria-label={label} />
}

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
  const [n, setN] = useState(10)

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
      n,
    })
    persist([repertoire, ...repertoires])
    open(repertoire.id, 'create')
  }

  return (
    <div className="app">
      <TopNav screen={screen} repertoireId={page.id ?? active?.id ?? null} />

      {!ready && (
        <div className="panel">
          <Spinner label="Loading saved data" />
        </div>
      )}

      {ready && location !== '/' && screen === 'list' && <Redirect to="/" />}

      {ready && page.id && !routeRepertoire && <Redirect to="/" />}

      {ready && screen === 'list' && location === '/' && (
        <ListScreen
          repertoires={repertoires}
          cardsByRep={cardsByRep}
          name={name}
          color={color}
          startText={startText}
          n={n}
          onName={setName}
          onColor={setColor}
          onStart={setStartText}
          onN={setN}
          onCreate={createNew}
          onOpen={open}
          onDelete={(id) => {
            persist(repertoires.filter((item) => item.id !== id))
            if (page.id === id) setLocation('/')
          }}
        />
      )}

      {ready && routeRepertoire && screen === 'create' && (
        <CreateScreen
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
    </div>
  )
}

function ListScreen(props: {
  repertoires: Repertoire[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  name: string
  color: 'white' | 'black'
  startText: string
  n: number
  onName: (value: string) => void
  onColor: (value: 'white' | 'black') => void
  onStart: (value: string) => void
  onN: (value: number) => void
  onCreate: () => void
  onOpen: (id: string, screen: Screen) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="panel">
      <div className="row">
        <input value={props.name} onChange={(event) => props.onName(event.target.value)} />
        <select
          value={props.color}
          onChange={(event) => props.onColor(event.target.value as 'white' | 'black')}
        >
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>
        <input value={props.startText} onChange={(event) => props.onStart(event.target.value)} />
        <input
          type="number"
          min={1}
          value={props.n}
          onChange={(event) => props.onN(Number(event.target.value))}
        />
        <button className="primary" type="button" onClick={props.onCreate}>
          Create repertoire
        </button>
      </div>
      <div className="list">
        {props.repertoires.map((repertoire) => {
          const cards = Object.values(props.cardsByRep[repertoire.id] ?? {})
          const due = cards.filter((card) => card.dueAt <= Date.now()).length
          const fresh = cards.filter((card) => card.rank === 0).length
          return (
            <div className="card" key={repertoire.id}>
              <div>
                <strong>{repertoire.name}</strong>
                <div className="muted">
                  {repertoire.color} · N={repertoire.n} · due {due} · new {fresh}
                </div>
              </div>
              <div className="row">
                <button type="button" onClick={() => props.onOpen(repertoire.id, 'create')}>
                  Create
                </button>
                <button type="button" onClick={() => props.onOpen(repertoire.id, 'edit')}>
                  Edit
                </button>
                <button type="button" onClick={() => props.onOpen(repertoire.id, 'view')}>
                  View
                </button>
                <button className="primary" type="button" onClick={() => props.onOpen(repertoire.id, 'train')}>
                  Train
                </button>
                <button className="danger" type="button" onClick={() => props.onDelete(repertoire.id)}>
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CreateScreen({
  repertoire,
  cards,
  onSave,
}: {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  onSave: (repertoire: Repertoire, cards: Record<string, SrsCard>) => void
}) {
  const engine = useMemo(() => getEngine(), [])
  const [source, setSource] = useState<OpponentSource>('engine')
  const [session] = useState(
    () =>
      new CreateSession({
        repertoire,
        cards,
        source: 'engine',
        engine,
        explorer: { mostPlayed: fetchMostPlayed },
      }),
  )
  const [state, setState] = useState(session.getState())
  const [busy, setBusy] = useState(true)
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMove[]>([])
  const [explorerBusy, setExplorerBusy] = useState(true)

  useEffect(() => {
    void session.start().then((next) => {
      setState(next)
      setBusy(false)
    })
  }, [session])

  useEffect(() => {
    let cancelled = false
    setExplorerBusy(true)
    setExplorerMoves([])
    void fetchMostPlayed(state.fen)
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
  }, [state.fen])

  async function playUser(san: string) {
    session.playUser(san)
    setState(session.getState())
    setBusy(true)
    const after = await session.playOpponent()
    setState(after)
    setBusy(false)
  }

  return (
    <div className="layout">
      <Board
        fen={state.fen}
        orientation={repertoire.color}
        movableColor={repertoire.color}
        onMove={(san) => {
          void playUser(san)
        }}
      />
      <div className="panel">
        <div className="row">
          <button
            type="button"
            className={source === 'engine' ? 'primary' : ''}
            onClick={() => {
              setSource('engine')
              session.setSource('engine')
            }}
          >
            Engine
          </button>
          <button
            type="button"
            className={source === 'lichess' ? 'primary' : ''}
            onClick={() => {
              setSource('lichess')
              session.setSource('lichess')
            }}
          >
            Lichess
          </button>
        </div>
        <MoveLine sans={[...repertoire.startSans, ...state.sans]} />
        <div className="status">{busy ? 'Engine thinking…' : state.message}</div>
        <div className="chips">
          {state.rankedMoves.map((move) => (
            <button
              key={move.uci}
              type="button"
              disabled={busy}
              onClick={() => {
                void playUser(move.san)
              }}
            >
              {move.rank}. {move.san} {move.evalText}
            </button>
          ))}
        </div>
        <div className="muted">Lichess</div>
        <div className="chips">
          {explorerBusy ? (
            <Spinner label="Loading Lichess moves" />
          ) : (
            explorerMoves.map((move) => (
              <button
                key={move.uci}
                type="button"
                disabled={busy}
                onClick={() => {
                  if (state.userTurn) {
                    void playUser(move.san)
                    return
                  }
                  setBusy(true)
                  void session.playOpponent(move.san).then((after) => {
                    setState(after)
                    setBusy(false)
                  })
                }}
              >
                {move.san} · {move.games}
              </button>
            ))
          )}
        </div>
        <div className="row">
          <button
            type="button"
            onClick={() => {
              setBusy(true)
              void session.back().then((after) => {
                setState(after)
                setBusy(false)
              })
            }}
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              setBusy(true)
              void session.playOpponent().then((after) => {
                setState(after)
                setBusy(false)
              })
            }}
          >
            Opponent move
          </button>
          <SaveButton
            onSave={() => {
              const next = session.save()
              onSave(repertoire, session.getCards())
              setState(next)
            }}
          />
        </div>
      </div>
    </div>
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
      <div className="panel">
        <div className="muted">
          Start {repertoire.startSans.join(' ')} · {repertoire.color} · N={repertoire.n}
        </div>
        <MoveLine sans={[...repertoire.startSans, ...sans]} />
        <div className="muted">
          Rank {cards[key]?.rank ?? '—'} · saved {acceptedMoves(repertoire, key).concat(opponentMoves(repertoire, key)).join(', ') || 'none'}
        </div>
        <div className="muted">Best moves</div>
        <div className="muted">Engine</div>
        <div className="chips engine">
          {rankedMoves.map((move) => (
            <button key={move.uci} type="button" onClick={() => playSan(move.san)}>
              {move.rank}. {move.san} {move.evalText}
            </button>
          ))}
        </div>
        <div className="muted">Lichess</div>
        <div className="chips">
          {explorerBusy ? (
            <Spinner label="Loading Lichess moves" />
          ) : (
            explorerMoves.map((move) => (
              <button key={move.uci} type="button" onClick={() => playSan(move.san)}>
                {move.san} · {move.games}
              </button>
            ))
          )}
        </div>
        <div className="row">
          <button type="button" onClick={goBack} disabled={ply === 0}>
            Back
          </button>
          <button type="button" onClick={goForward} disabled={ply >= line.length}>
            Forward
          </button>
          <SaveButton
            label="Save line"
            onSave={() => {
              saveFromStart(repertoire, sans)
              pruneUnreachable(repertoire)
              const nextCards = ensureCards(cards, listUserPositions(repertoire), Date.now())
              onSave({ ...repertoire }, nextCards)
            }}
          />
          <button
            type="button"
            onClick={() => {
              showPly([], 0)
            }}
          >
            Reset
          </button>
        </div>
      </div>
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
    return <div className="panel muted">No saved positions yet.</div>
  }

  return (
    <div>
      <div className="view-title muted">
        {repertoire.name} · {positions.length} positions
      </div>
      <div className="board-grid">
        {positions.map((key) => {
          const node = repertoire.nodes[key]
          const card = cards[key]
          const path = findPath(repertoire, key) ?? []
          const lineSans = [...repertoire.startSans, ...path]
          const due = !card || card.dueAt <= now
          return (
            <div className="board-card" key={key}>
              <Board
                fen={node?.fen ?? startFen(repertoire)}
                orientation={repertoire.color}
                viewOnly
                mini
                arrows={arrowsForSans(node?.fen ?? startFen(repertoire), acceptedMoves(repertoire, key))}
              />
              {lineSans.length > 0 ? (
                <MoveLine className="muted" sans={lineSans} lastCount={6} />
              ) : (
                <div className="muted">Start</div>
              )}
              <div className="chips">
                {acceptedMoves(repertoire, key).map((san) => (
                  <span className="chip" key={san}>
                    {san}
                  </span>
                ))}
              </div>
              <div className="stats">
                <span>rank {card?.rank ?? 0}</span>
                <span>ease {card?.ease ?? 2.5}</span>
                <span>reps {card?.reps ?? 0}</span>
                <span>lapses {card?.lapses ?? 0}</span>
                <span>{due ? 'due' : 'later'}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TrainScreen({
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
      const next = await session.nextBranch()
      setState(next)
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
        hintSquares={state.hintSquares}
        solveMoves={state.solveMoves}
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
      <div className="panel">
        <div className={`status ${state.message === 'Wrong move' ? 'wrong' : ''}`}>{state.message}</div>
        <div className="muted">
          Rank {prepared[state.fenKey]?.rank ?? 0} · due left {state.dueLeft} · misses {localStats.misses}
        </div>
        <div className="row">
          <button
            type="button"
            onClick={() => {
              const next = session.hint()
              setState(next)
              const nextStats = { ...localStats, hints: localStats.hints + 1 }
              setLocalStats(nextStats)
              persist(nextStats)
            }}
          >
            Hint
          </button>
          <button
            type="button"
            onClick={() => {
              const next = session.solve()
              setState(next)
              const nextStats = { ...localStats, solves: localStats.solves + 1 }
              setLocalStats(nextStats)
              persist(nextStats)
            }}
          >
            Solve
          </button>
          <button
            type="button"
            onClick={() => {
              void session.nextBranch().then(setState)
            }}
          >
            Next card
          </button>
        </div>
      </div>
    </div>
  )
}
