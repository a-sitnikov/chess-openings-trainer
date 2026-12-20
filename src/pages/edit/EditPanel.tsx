import { useEffect, useMemo, useState } from 'react'
import { Button, Group, Loader, Text } from '@mantine/core'
import { MoveLine } from 'src/ui/MoveLine'
import { SaveButton } from 'src/ui/SaveButton'
import { SidePanel } from 'src/ui/SidePanel'
import { ENGINE_NAME, getEngine } from 'src/utils/engine/stockfish'
import type { RankedMove as RankedMoveData } from 'src/utils/engine/types'
import { useMostPlayed } from './utils/useMostPlayed'
import {
  chainLastFen,
  chainMoves,
  chainSans,
  chainsMatchingPrefix,
  createChain,
  saveAction,
} from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import { putChain } from 'src/utils/storage/local'
import { MoveChipContent } from './MoveChipContent'
import { RankedMove } from './RankedMove'

function bestMoveClass(
  san: string,
  currentMove: string | undefined,
  repertoireMoves: Set<string>,
): string | undefined {
  if (san === currentMove) return 'current-move'
  if (repertoireMoves.has(san)) return 'repertoire-move'
  return undefined
}

function chipAriaLabel(parts: Array<string | number | undefined>): string {
  return parts.filter((part) => part !== undefined).join(' ')
}

function gamesLabel(games: number): string {
  return `*${games}`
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

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  chain: Chain | null
  onChainChange: (chain: Chain) => void
  sans: string[]
  fen: string
  canForward: boolean
  onBack: () => void
  onForward: () => void
  onReset: () => void
  onPlaySan: (san: string) => void
  onHoverSan: (san: string | null) => void
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditPanel({
  repertoire,
  cards,
  chains,
  setChains,
  chain,
  onChainChange,
  sans,
  fen,
  canForward,
  onBack,
  onForward,
  onReset,
  onPlaySan,
  onHoverSan,
  onSave,
}: IProps) {
  const engine = useMemo(() => getEngine(), [])
  const [ranked, setRanked] = useState<{ fen: string; moves: RankedMoveData[] } | null>(null)
  const rankedMoves = ranked?.fen === fen ? ranked.moves : []
  const { explorerMoves, explorerBusy } = useMostPlayed(fen)
  const gamesBySan = new Map(explorerMoves.map((move) => [move.san, move.games]))
  const evalBySan = new Map(rankedMoves.map((move) => [move.san, move.evalText]))
  const action = saveAction(chain, sans, chains)
  const savedMoves = nextChainMoves(chains, sans)
  const currentMove = currentChainMove(chain, sans)
  const repertoireMoves = new Set(savedMoves.filter((san) => san !== currentMove))
  const rank = chain ? cards[chain.id]?.rank : undefined
  const chainId = chain?.id
  const saveLabel = !chain || action === 'create' ? 'Create new' : 'Update'
  const saved = action === 'saved'
  const canSave = action === 'create' || action === 'update'
  const canBack = sans.length > 0

  useEffect(() => {
    const controller = new AbortController()

    void engine.rankMoves(fen, 5).then((moves) => {
      if (!controller.signal.aborted) setRanked({ fen, moves })
    })

    return () => {
      controller.abort()
    }
  }, [engine, fen])

  function saveHandle() {
    if (action === 'saved' || action === 'disabled') return
    const nextCards = ensureCards(cards, chain ? [chain.id] : [], Date.now())
    if (action === 'update' && chain) {
      const nextChain = {
        ...chain,
        sans: chainSans(sans),
        lastFen: chainLastFen(repertoire.startSans, sans),
      }
      const nextChains = chains.map((item) => (item.id === chain.id ? nextChain : item))
      onChainChange(nextChain)
      setChains(nextChains)
      void putChain(nextChain).then(() => {
        onSave(repertoire, nextCards)
      })
      return
    }

    const created = createChain(repertoire.id, repertoire.startSans, sans)
    const withCard = ensureCards(nextCards, [created.id], Date.now())
    onChainChange(created)
    setChains([...chains, created])
    void putChain(created).then(() => {
      onSave(repertoire, withCard)
    })
  }

  return (
    <SidePanel
      actionsGap="xs"
      actions={
        <>
          <Button variant="default" onClick={onBack} disabled={!canBack}>
            Back
          </Button>
          <Button variant="default" onClick={onForward} disabled={!canForward}>
            Forward
          </Button>
          <SaveButton label={saveLabel} saved={saved} disabled={!canSave} onSave={saveHandle} />
          <Button variant="default" onClick={onReset} disabled={!canBack}>
            Reset
          </Button>
        </>
      }
    >
      <Text fw={700}>{repertoire.name}</Text>
      <Text c="dimmed" size="sm">
        Start {repertoire.startSans.join(' ')} · {repertoire.color}
      </Text>
      <MoveLine sans={[...repertoire.startSans, ...sans]} />
      <Text c="dimmed" size="sm">
        Rank {rank ?? '—'} · saved {savedMoves.join(', ') || 'none'}
      </Text>
      <Text c="dimmed" size="sm">
        Chain {chainId ?? '—'}
      </Text>
      <Text fw={700}>Best moves</Text>
      <Text c="dimmed" size="sm">
        {ENGINE_NAME}
      </Text>
      <Group gap="xs" mih={24}>
        {rankedMoves.map((move) => (
          <RankedMove
            key={move.uci}
            move={move}
            games={gamesBySan.get(move.san)}
            currentMove={currentMove}
            repertoireMoves={repertoireMoves}
            onPlaySan={onPlaySan}
            onHoverSan={onHoverSan}
          />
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
              className={bestMoveClass(move.san, currentMove, repertoireMoves)}
              size="compact-xs"
              radius="xl"
              variant="default"
              aria-label={chipAriaLabel([
                move.san,
                evalBySan.get(move.san),
                gamesLabel(move.games),
              ])}
              onClick={() => onPlaySan(move.san)}
              onMouseEnter={() => onHoverSan(move.san)}
              onMouseLeave={() => onHoverSan(null)}
            >
              <MoveChipContent
                san={move.san}
                evalText={evalBySan.get(move.san)}
                games={move.games}
              />
            </Button>
          ))
        )}
      </Group>
    </SidePanel>
  )
}
