export function MoveLine({
  sans,
  lastCount,
  className,
}: {
  sans: string[]
  lastCount?: number
  className?: string
}) {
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
        const spaced = truncated
        return (
          <span key={`${index}-${san}`}>
            {offset > 0 ? ' ' : null}
            {white ? (
              <>
                <span className="move-no">{spaced ? `${moveNo}. ` : `${moveNo}.`}</span>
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
