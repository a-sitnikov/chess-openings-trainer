interface IProps {
  sans: string[]
  lastCount?: number
  className?: string
}

export function MoveLine({
  sans,
  lastCount,
  className,
}: IProps) {
  const start = lastCount ? Math.max(0, sans.length - lastCount) : 0
  const shown = sans.slice(start)
  const truncated = start > 0

  return (
    <div className={className}>
      {truncated ? '... ' : null}
      {shown.map((san, offset) => {
        const index = start + offset
        const moveNo = Math.floor(index / 2) + 1
        const white = index % 2 === 0
        return (
          <span key={`${index}-${san}`}>
            {offset > 0 ? ' ' : null}
            {white ? (
              <>
                <span className="move-no">{`${moveNo}. `}</span>
                <span className="move-san">{san}</span>
              </>
            ) : (
              <span className="move-san">{san}</span>
            )}
          </span>
        )
      })}
    </div>
  )
}
