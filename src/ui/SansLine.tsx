import clsx from 'clsx'

interface IProps {
  sans: string[]
  multiline?: boolean
  className?: string
}

export function SansLine({
  sans,
  multiline,
  className,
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
                  <span className="move-san">{san}</span>
                </>
              ) : (
                <span className="move-san">{san}</span>
              )}
            </span>
          )
        })}
      </span>
    </div>
  )
}
