import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { Center, Loader } from '@mantine/core'
import { Board } from '../../ui/Board'
import { arrowsForSans, lastMoveSquares } from '../../utils/chess/position'
import { getEngine } from '../../utils/engine/stockfish'
import type { RankedMove } from '../../utils/engine/types'
import { isAbortError } from '../../utils/error'
import { fetchMostPlayed, type ExplorerMove } from '../../utils/explorer/lichess'
import {
  chainLastFen,
  chainMoves,
  chainSans,
  chainsMatchingPrefix,
  createChain,
  pickChainForLine,
  pickEditChain,
  saveAction,
  startFen,
} from '../../utils/repertoire/chains'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'
import { useChains } from '../../utils/repertoire/useChains'
import { ensureCards, type SrsCard } from '../../utils/srs/schedule'
import { putChain } from '../../utils/storage/local'
import { EditPanel } from './EditPanel'

function chessAfter(repertoire: RepertoireMeta, sans: string[]): Chess {
  const next = new Chess(startFen(repertoire))
  for (const san of sans) next.move(san)
  return next
}

function nextChainMoves(chains: Chain[], sans: string[]): string[] {
  const moves = new Set<string>()
  for (const chain of chainsMatchingPrefix(chains, sans)) {
    const movesList = chainMoves(chain.sans)
    if (movesList[sans.length]) moves.add(movesList[sans.length]!)
  }
  return [...moves]
}

function currentChainMove(chain: Chain | null, sans: string[]): string | undefined {
  if (!chain) return undefined
  const moves = chainMoves(chain.sans)
  if (sans.length >= moves.length) return undefined
  if (!sans.every((san, index) => moves[index] === san)) return undefined
  return moves[sans.length]
}

function chainFromInitial(chains: Chain[], initialSans: string[]): Chain | null {
  if (initialSans.length === 0) return null
  const matches = chainsMatchingPrefix(chains, initialSans)
  return (
    matches.find((chain) => chain.sans === chainSans(initialSans)) ?? matches[0] ?? null
  )
}

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  initialSans?: string[]
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditScreen({
  repertoire,
  cards,
  initialSans = [],
  onSave,
}: IProps) {
  const engine = useMemo(() => getEngine(), [])
  const { chains, setChains, loading } = useChains(repertoire.id)
  const [chain, setChain] = useState<Chain | null>(null)
  const [chess, setChess] = useState(() => chessAfter(repertoire, initialSans))
  const [line, setLine] = useState<string[]>(() => [...initialSans])
  const [ply, setPly] = useState(() => initialSans.length)
  const [rankedMoves, setRankedMoves] = useState<RankedMove[]>([])
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMove[]>([])
  const [explorerBusy, setExplorerBusy] = useState(true)
  const [hoverSan, setHoverSan] = useState<string | null>(null)
  const [opened, setOpened] = useState(false)
  const fen = chess.fen()
  const sans = line.slice(0, ply)
  const action = saveAction(chain, sans, chains ?? [])
  const savedMoves = chains ? nextChainMoves(chains, sans) : []
  const currentMove = currentChainMove(chain, sans)
  const repertoireMoves = new Set(savedMoves.filter((san) => san !== currentMove))
  const repertoireArrows = currentMove ? arrowsForSans(fen, [currentMove]) : []
  const hoverArrows = hoverSan ? arrowsForSans(fen, [hoverSan]) : []
  const boardArrows = [
    ...repertoireArrows,
    ...hoverArrows.filter(
      (arrow) =>
        !repertoireArrows.some((saved) => saved.from === arrow.from && saved.to === arrow.to),
    ),
  ]
  const saveLabel = !chain || action === 'create' ? 'Create new' : 'Update'

  function showPly(nextLine: string[], nextPly: number) {
    const next = new Chess(startFen(repertoire))
    for (const san of nextLine.slice(0, nextPly)) next.move(san)
    setChess(next)
    setLine(nextLine)
    setPly(nextPly)
    setHoverSan(null)
    if (chains) {
      setChain((current) => pickChainForLine(chains, current, nextLine.slice(0, nextPly)))
    }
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
    if (!chains || action === 'saved' || action === 'disabled') return
    const nextCards = ensureCards(cards, chain ? [chain.id] : [], Date.now())
    if (action === 'update' && chain) {
      const nextChain = {
        ...chain,
        sans: chainSans(sans),
        lastFen: chainLastFen(repertoire.startSans, sans),
      }
      const nextChains = chains.map((item) => (item.id === chain.id ? nextChain : item))
      setChain(nextChain)
      setChains(nextChains)
      void putChain(nextChain).then(() => {
        onSave(repertoire, nextCards)
      })
      return
    }

    const created = createChain(repertoire.id, repertoire.startSans, sans)
    const withCard = ensureCards(nextCards, [created.id], Date.now())
    setChain(created)
    setChains([...chains, created])
    void putChain(created).then(() => {
      onSave(repertoire, withCard)
    })
  }

  function resetHandle() {
    showPly([], 0)
  }

  useEffect(() => {
    if (!chains || opened) return
    const selected = chainFromInitial(chains, initialSans) ?? pickEditChain(chains, cards, Date.now())
    setChain(selected)
    if (selected) {
      const selectedSans = chainMoves(selected.sans)
      showPly(selectedSans, selectedSans.length)
    }
    else showPly([], 0)
    setOpened(true)
  }, [chains, cards, initialSans, opened])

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

  if (loading || !chains || !opened) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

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
        chainId={chain?.id}
        rank={chain ? cards[chain.id]?.rank : undefined}
        savedMoves={savedMoves}
        currentMove={currentMove}
        saveLabel={saveLabel}
        saved={action === 'saved'}
        canSave={action === 'create' || action === 'update'}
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
