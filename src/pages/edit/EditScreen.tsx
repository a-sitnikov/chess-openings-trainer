import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { Board } from '../../ui/Board'
import { arrowsForSans, lastMoveSquares, positionKey } from '../../utils/chess/position'
import { getEngine } from '../../utils/engine/stockfish'
import type { RankedMove } from '../../utils/engine/types'
import { isAbortError } from '../../utils/error'
import { fetchMostPlayed, type ExplorerMove } from '../../utils/explorer/lichess'
import {
  acceptedMoves,
  childMoves,
  isLineSaved,
  listUserPositions,
  pruneUnreachable,
  sansEndingWithUserMove,
  saveFromStart,
  startFen,
} from '../../utils/repertoire/tree'
import type { Repertoire } from '../../utils/repertoire/types'
import { ensureCards, type SrsCard } from '../../utils/srs/schedule'
import { EditPanel } from './EditPanel'

function chessAfter(repertoire: Repertoire, sans: string[]): Chess {
  const next = new Chess(startFen(repertoire))
  for (const san of sans) next.move(san)
  return next
}

interface IProps {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  initialSans?: string[]
  onSave: (repertoire: Repertoire, cards: Record<string, SrsCard>) => void
}

export function EditScreen({
  repertoire,
  cards,
  initialSans = [],
  onSave,
}: IProps) {
  const engine = useMemo(() => getEngine(), [])
  const [chess, setChess] = useState(() => chessAfter(repertoire, initialSans))
  const [line, setLine] = useState<string[]>(() => [...initialSans])
  const [ply, setPly] = useState(() => initialSans.length)
  const [rankedMoves, setRankedMoves] = useState<RankedMove[]>([])
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMove[]>([])
  const [explorerBusy, setExplorerBusy] = useState(true)
  const [hoverSan, setHoverSan] = useState<string | null>(null)
  const fen = chess.fen()
  const key = positionKey(fen)
  const sans = line.slice(0, ply)
  const savableSans = sansEndingWithUserMove(repertoire, sans)
  const savedMoves = childMoves(repertoire, key)
  const repertoireMoves = new Set(savedMoves)
  const repertoireArrows = arrowsForSans(fen, acceptedMoves(repertoire, key))
  const hoverArrows = hoverSan ? arrowsForSans(fen, [hoverSan]) : []
  const boardArrows = [
    ...repertoireArrows,
    ...hoverArrows.filter(
      (arrow) =>
        !repertoireArrows.some((saved) => saved.from === arrow.from && saved.to === arrow.to),
    ),
  ]

  function showPly(nextLine: string[], nextPly: number) {
    const next = new Chess(startFen(repertoire))
    for (const san of nextLine.slice(0, nextPly)) next.move(san)
    setChess(next)
    setLine(nextLine)
    setPly(nextPly)
    setHoverSan(null)
  }

  function playSan(san: string) {
    const nextLine = [...line.slice(0, ply), san]
    showPly(nextLine, nextLine.length)
  }

  function backHandle() {
    if (ply === 0) return
    showPly(line, ply - 1)
  }

  function forwardHandle() {
    if (ply >= line.length) return
    showPly(line, ply + 1)
  }

  function saveHandle() {
    saveFromStart(repertoire, savableSans)
    pruneUnreachable(repertoire)
    const nextCards = ensureCards(cards, listUserPositions(repertoire), Date.now())
    onSave({ ...repertoire }, nextCards)
  }

  function resetHandle() {
    showPly([], 0)
  }

  useEffect(() => {
    const controller = new AbortController()
    setExplorerBusy(true)
    setRankedMoves([])
    setExplorerMoves([])

    void engine.rankMoves(fen, 5).then((moves) => {
      if (!controller.signal.aborted) setRankedMoves(moves)
    })

    void fetchMostPlayed(fen, controller.signal)
      .then((moves) => {
        if (!controller.signal.aborted) setExplorerMoves(moves)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAbortError(error)) return
        setExplorerMoves([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setExplorerBusy(false)
      })

    return () => {
      controller.abort()
    }
  }, [engine, fen])

  return (
    <div className="layout">
      <Board
        fen={fen}
        orientation={repertoire.color}
        movableColor="both"
        lastMove={lastMoveSquares([...repertoire.startSans, ...sans])}
        arrows={boardArrows}
        arrowBrush="gray"
        onMove={playSan}
      />
      <EditPanel
        repertoire={repertoire}
        sans={sans}
        rank={cards[key]?.rank}
        savedMoves={savedMoves}
        lineSaved={isLineSaved(repertoire, savableSans)}
        canBack={ply > 0}
        canForward={ply < line.length}
        rankedMoves={rankedMoves}
        explorerMoves={explorerMoves}
        explorerBusy={explorerBusy}
        repertoireMoves={repertoireMoves}
        onBack={backHandle}
        onForward={forwardHandle}
        onSave={saveHandle}
        onReset={resetHandle}
        onPlaySan={playSan}
        onHoverSan={setHoverSan}
      />
    </div>
  )
}
