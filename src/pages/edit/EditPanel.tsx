import { Button, Group, Loader, Text } from '@mantine/core'
import { MoveLine } from '../../ui/MoveLine'
import { SaveButton } from '../../ui/SaveButton'
import { SidePanel } from '../../ui/SidePanel'
import { ENGINE_NAME } from '../../utils/engine/stockfish'
import type { RankedMove } from '../../utils/engine/types'
import type { ExplorerMove } from '../../utils/explorer/lichess'
import type { RepertoireMeta } from '../../utils/repertoire/types'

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

function MoveChipContent({
  rank,
  san,
  evalText,
  games,
}: {
  rank?: number
  san: string
  evalText?: string
  games?: number
}) {
  return (
    <span className="move-chip">
      {rank != null ? <span>{rank}.</span> : null}
      <span>{san}</span>
      {evalText ? <span className="move-chip-info">{evalText}</span> : null}
      {games != null ? <span className="move-chip-info">{gamesLabel(games)}</span> : null}
    </span>
  )
}

interface IProps {
  repertoire: RepertoireMeta
  sans: string[]
  chainId: string | undefined
  rank: number | undefined
  savedMoves: string[]
  currentMove: string | undefined
  saveLabel: string
  saved: boolean
  canSave: boolean
  canBack: boolean
  canForward: boolean
  rankedMoves: RankedMove[]
  explorerMoves: ExplorerMove[]
  explorerBusy: boolean
  repertoireMoves: Set<string>
  onBack: () => void
  onForward: () => void
  onSave: () => void
  onReset: () => void
  onPlaySan: (san: string) => void
  onHoverSan: (san: string | null) => void
}

export function EditPanel({
  repertoire,
  sans,
  chainId,
  rank,
  savedMoves,
  currentMove,
  saveLabel,
  saved,
  canSave,
  canBack,
  canForward,
  rankedMoves,
  explorerMoves,
  explorerBusy,
  repertoireMoves,
  onBack,
  onForward,
  onSave,
  onReset,
  onPlaySan,
  onHoverSan,
}: IProps) {
  const gamesBySan = new Map(explorerMoves.map((move) => [move.san, move.games]))
  const evalBySan = new Map(rankedMoves.map((move) => [move.san, move.evalText]))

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
          <SaveButton label={saveLabel} saved={saved} disabled={!canSave} onSave={onSave} />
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
        {rankedMoves.map((move) => {
          function playSanHandle() {
            onPlaySan(move.san)
          }

          function hoverHandle() {
            onHoverSan(move.san)
          }

          function leaveHandle() {
            onHoverSan(null)
          }

          const games = gamesBySan.get(move.san)

          return (
            <Button
              key={move.uci}
              className={bestMoveClass(move.san, currentMove, repertoireMoves)}
              size="compact-xs"
              radius="xl"
              variant="default"
              aria-label={chipAriaLabel([
                `${move.rank}.`,
                move.san,
                move.evalText,
                games != null ? gamesLabel(games) : undefined,
              ])}
              onClick={playSanHandle}
              onMouseEnter={hoverHandle}
              onMouseLeave={leaveHandle}
            >
              <MoveChipContent
                rank={move.rank}
                san={move.san}
                evalText={move.evalText}
                games={games}
              />
            </Button>
          )
        })}
      </Group>
      <Text c="dimmed" size="sm">
        Lichess
      </Text>
      <Group gap="xs">
        {explorerBusy ? (
          <Loader size="sm" aria-label="Loading Lichess moves" />
        ) : (
          explorerMoves.map((move) => {
            function playSanHandle() {
              onPlaySan(move.san)
            }

            function hoverHandle() {
              onHoverSan(move.san)
            }

            function leaveHandle() {
              onHoverSan(null)
            }

            const evalText = evalBySan.get(move.san)

            return (
              <Button
                key={move.uci}
                className={bestMoveClass(move.san, currentMove, repertoireMoves)}
                size="compact-xs"
                radius="xl"
                variant="default"
                aria-label={chipAriaLabel([move.san, evalText, gamesLabel(move.games)])}
                onClick={playSanHandle}
                onMouseEnter={hoverHandle}
                onMouseLeave={leaveHandle}
              >
                <MoveChipContent
                  san={move.san}
                  evalText={evalText}
                  games={move.games}
                />
              </Button>
            )
          })
        )}
      </Group>
    </SidePanel>
  )
}
