function gamesLabel(games: number): string {
  return `*${games}`
}

interface IProps {
  rank?: number
  san: string
  evalText?: string
  games?: number
}

export function MoveChipContent({
  rank,
  san,
  evalText,
  games,
}: IProps) {
  return (
    <span className="move-chip">
      {rank != null ? <span>{rank}.</span> : null}
      <span>{san}</span>
      {evalText ? <span className="move-chip-info">{evalText}</span> : null}
      {games != null ? <span className="move-chip-info">{gamesLabel(games)}</span> : null}
    </span>
  )
}
