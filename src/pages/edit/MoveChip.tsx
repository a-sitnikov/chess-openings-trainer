import { Button } from '@mantine/core'
import clsx from 'clsx'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'

function chipAriaLabel(parts: Array<string | number | undefined>): string {
  return parts.filter((part) => part !== undefined).join(' ')
}

function gamesLabel(games: number): string {
  return `*${games}`
}

interface IProps {
  rank?: number
  san: string
  evalText?: string
  games?: number
  currentMove: string | undefined
  repertoireMoves: Set<string>
  onHoverSan: (san: string | null) => void
}

export function MoveChip({
  rank,
  san,
  evalText,
  games,
  currentMove,
  repertoireMoves,
  onHoverSan,
}: IProps) {
  const playSan = useContextBoardStore((state) => state.playSan)

  return (
    <Button
      className={clsx({
        'current-move': san === currentMove,
        'repertoire-move': san !== currentMove && repertoireMoves.has(san),
      })}
      size="compact-xs"
      radius="xl"
      variant="default"
      aria-label={chipAriaLabel([
        rank != null ? `${rank}.` : undefined,
        san,
        evalText,
        games != null ? gamesLabel(games) : undefined,
      ])}
      onClick={() => playSan(san)}
      onMouseEnter={() => onHoverSan(san)}
      onMouseLeave={() => onHoverSan(null)}
    >
      <span className="move-chip">
        {rank != null ? <span>{rank}.</span> : null}
        <span>{san}</span>
        {evalText ? <span className="move-chip-info">{evalText}</span> : null}
        {games != null ? <span className="move-chip-info">{gamesLabel(games)}</span> : null}
      </span>
    </Button>
  )
}
