import clsx from 'clsx'

interface IProps {
  sans: string[]
  multiline?: boolean
  className?: string
  startCount?: number
  playedCount?: number
}

function sanClass(index: number, startCount?: number, playedCount?: number): string {
  if (startCount !== undefined && index < startCount) return 'move-san-start'
  if (playedCount !== undefined && index >= playedCount) return 'move-san-unplayed'
  return 'move-san'
}

export function SansLine({
  sans,
  multiline,
  className,
  startCount,
  playedCount,
}: IProps) {
  return (
    <div className={clsx('sans-line', multiline && 'sans-line-multiline', className)}>
      <span>
        {sans.map((san, index) => {
          const white = index % 2 === 0
          return (
            <span key={`${index}-${san}`}>
              {index > 0 ? ' ' : null}
              {white ? (
                <>
                  <span className="move-no">{`${Math.floor(index / 2) + 1}. `}</span>
                  <span className={sanClass(index, startCount, playedCount)}>{san}</span>
                </>
              ) : (
                <span className={sanClass(index, startCount, playedCount)}>{san}</span>
              )}
            </span>
          )
        })}
      </span>
    </div>
  )
}
