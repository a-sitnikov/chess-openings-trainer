import { Button } from '@mantine/core'
import type { RankedMove as RankedMoveData } from '../../utils/engine/types'
import { MoveChipContent } from './MoveChipContent'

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

interface IProps {
  move: RankedMoveData
  games?: number
  currentMove: string | undefined
  repertoireMoves: Set<string>
  onPlaySan: (san: string) => void
  onHoverSan: (san: string | null) => void
}

export function RankedMove({
  move,
  games,
  currentMove,
  repertoireMoves,
  onPlaySan,
  onHoverSan,
}: IProps) {
  function playSanHandle() {
    onPlaySan(move.san)
  }

  function hoverHandle() {
    onHoverSan(move.san)
  }

  function leaveHandle() {
    onHoverSan(null)
  }

  return (
    <Button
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
}
