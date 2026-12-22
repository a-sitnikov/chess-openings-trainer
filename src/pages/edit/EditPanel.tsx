import { useEffect, useMemo, useState } from 'react'
import { Button, Group, Loader, Stack, Text } from '@mantine/core'
import { SansLine } from 'src/ui/SansLine'
import { SaveButton } from 'src/ui/SaveButton'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import { ENGINE_NAME, getEngine } from 'src/utils/engine/stockfish'
import type { RankedMove as RankedMoveData } from 'src/utils/engine/types'
import { useEngineSettings } from 'src/utils/engine/useEngineSettings'
import { useMostPlayed } from './utils/useMostPlayed'
import {
  chainMoves,
  chainsMatchingPrefix,
  createChain,
  saveAction,
} from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { createCard, ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import { deleteChain, putChain } from 'src/utils/storage/local'
import { EditTitle } from './EditTitle'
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

function lineSans(chain: Chain | null, sans: string[]): string[] {
  if (!chain) return sans
  const moves = chainMoves(chain.sans)
  if (sans.length > moves.length) return sans
  if (!sans.every((san, index) => moves[index] === san)) return sans
  return moves
}

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  chain: Chain | null
  framed: boolean
  onChainChange: (chain: Chain) => void
  onHoverSan: (san: string | null) => void
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditPanel({
  repertoire,
  cards,
  chains,
  setChains,
  chain,
  framed,
  onChainChange,
  onHoverSan,
  onSave,
}: IProps) {
  const sans = useContextBoardStore((state) => state.sans)
  const fen = useContextBoardStore((state) => state.fen)
  const canBack = useContextBoardStore((state) => state.canBack)
  const canForward = useContextBoardStore((state) => state.canForward)
  const playSan = useContextBoardStore((state) => state.playSan)
  const back = useContextBoardStore((state) => state.back)
  const forward = useContextBoardStore((state) => state.forward)
  const engine = useMemo(() => getEngine(), [])
  const engineSettings = useEngineSettings()
  const [ranked, setRanked] = useState<{ fen: string; moves: RankedMoveData[] } | null>(null)
  const rankedMoves = ranked?.fen === fen ? ranked.moves : []
  const { explorerMoves, explorerBusy } = useMostPlayed(fen)
  const evalBySan = new Map(rankedMoves.map((move) => [move.san, move.evalText]))
  const action = saveAction(chain, sans, chains)
  const savedMoves = nextChainMoves(chains, sans)
  const currentMove = currentChainMove(chain, sans)
  const repertoireMoves = new Set(savedMoves.filter((san) => san !== currentMove))

  useEffect(() => {
    if (!engineSettings) return
    const controller = new AbortController()

    void engine.rankMoves(fen, engineSettings.moves, engineSettings.depth).then((moves) => {
      if (!controller.signal.aborted) setRanked({ fen, moves })
    })

    return () => {
      controller.abort()
    }
  }, [engine, engineSettings, fen])

  function saveHandle() {
    if (action === 'saved' || action === 'disabled') return
    if (action === 'update' && chain) {
      const nextChain = createChain(repertoire.id, repertoire.startSans, sans)
      const nextCards = { ...cards }
      delete nextCards[chain.sans]
      nextCards[nextChain.sans] = createCard(nextChain.sans, Date.now())
      onChainChange(nextChain)
      setChains([...chains.filter((item) => item.sans !== chain.sans), nextChain])
      void deleteChain(repertoire.id, chain.sans)
        .then(() => putChain(nextChain))
        .then(() => {
          onSave(repertoire, nextCards)
        })
      return
    }

    const created = createChain(repertoire.id, repertoire.startSans, sans)
    onChainChange(created)
    setChains([...chains, created])
    void putChain(created).then(() => {
      onSave(repertoire, ensureCards(cards, [created.sans], Date.now()))
    })
  }

  const body = (
    <>
      {framed ? <EditTitle repertoire={repertoire} cards={cards} onSave={onSave} /> : null}
      <SansLine
        className="edit-line"
        multiline
        sans={[...repertoire.startSans, ...lineSans(chain, sans)]}
        startCount={repertoire.startSans.length}
        playedCount={repertoire.startSans.length + sans.length}
      />
      <Text fw={700}>Best moves</Text>
      <Text c="dimmed" size="sm">
        {ENGINE_NAME}
      </Text>
      <Group gap="xs" mih={24}>
        {rankedMoves.map((move) => (
          <RankedMove
            key={move.uci}
            move={move}
            games={explorerMoves.find((explorerMove) => explorerMove.san === move.san)?.games}
            currentMove={currentMove}
            repertoireMoves={repertoireMoves}
            onPlaySan={playSan}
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
              onClick={() => playSan(move.san)}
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
    </>
  )
  const actions = (
    <>
      <Button variant="default" onClick={back} disabled={!canBack}>
        Back
      </Button>
      <Button variant="default" onClick={forward} disabled={!canForward}>
        Forward
      </Button>
      <SaveButton
        label={!chain || action === 'create' ? 'Create new' : 'Update'}
        saved={action === 'saved'}
        disabled={!(action === 'create' || action === 'update')}
        onSave={saveHandle}
      />
    </>
  )

  if (!framed) {
    return (
      <>
        <Stack className="edit-body" gap="sm">
          {body}
        </Stack>
        <Group className="edit-actions" gap="xs">
          {actions}
        </Group>
      </>
    )
  }

  return (
    <SidePanel actionsGap="xs" actions={actions}>
      {body}
    </SidePanel>
  )
}
