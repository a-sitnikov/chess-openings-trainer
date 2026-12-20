import { useEffect, useState } from 'react'
import { Chess } from 'chess.js'
import { Center, Loader } from '@mantine/core'
import { Board } from '../../ui/Board'
import { arrowsForSans, lastMoveSquares } from '../../utils/chess/position'
import {
  chainMoves,
  chainSans,
  chainsMatchingPrefix,
  pickChainForLine,
  pickEditChain,
  startFen,
} from '../../utils/repertoire/chains'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'
import { useChains } from '../../utils/repertoire/useChains'
import type { SrsCard } from '../../utils/srs/schedule'
import { EditPanel } from './EditPanel'

function chessAfter(repertoire: RepertoireMeta, sans: string[]): Chess {
  const next = new Chess(startFen(repertoire))
  for (const san of sans) next.move(san)
  return next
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
  const { chains, setChains, loading } = useChains(repertoire.id)
  const [chain, setChain] = useState<Chain | null>(null)
  const [chess, setChess] = useState(() => chessAfter(repertoire, initialSans))
  const [line, setLine] = useState<string[]>(() => [...initialSans])
  const [ply, setPly] = useState(() => initialSans.length)
  const [hoverSan, setHoverSan] = useState<string | null>(null)
  const [opened, setOpened] = useState(false)
  const fen = chess.fen()
  const sans = line.slice(0, ply)
  const currentMove = currentChainMove(chain, sans)
  const repertoireArrows = currentMove ? arrowsForSans(fen, [currentMove]) : []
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

  function resetHandle() {
    showPly([], 0)
  }

  function setChainsHandle(nextChains: Chain[]) {
    setChains(nextChains)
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
        cards={cards}
        chains={chains}
        setChains={setChainsHandle}
        chain={chain}
        onChainChange={setChain}
        sans={sans}
        fen={fen}
        canForward={ply < line.length}
        onBack={backHandle}
        onForward={forwardHandle}
        onReset={resetHandle}
        onPlaySan={playSan}
        onHoverSan={setHoverSan}
        onSave={onSave}
      />
    </div>
  )
}
