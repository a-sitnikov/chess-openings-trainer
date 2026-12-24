import type { MouseEvent } from 'react'

interface IProps {
  moves: string[]
  expandable: boolean
  expanded: boolean
  incomplete: boolean
  opponentGames?: number
  root?: boolean
  onEdit?: () => void
  onToggleExpand?: () => void
}

export function ChainTreeLabel({
  moves,
  expandable,
  expanded,
  incomplete,
  opponentGames,
  root,
  onEdit,
  onToggleExpand,
}: IProps) {
  const mark = expandable ? (expanded ? '- ' : '+ ') : ''

  function expandHandle(event: MouseEvent<HTMLSpanElement>) {
    event.stopPropagation()
    onToggleExpand?.()
  }

  function editHandle(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onEdit?.()
  }

  if (root) {
    return (
      <span className="view-chain-tree-root">
        <span className="view-chain-tree-expand" onClick={expandHandle}>
          {mark}
        </span>
        {moves[0]}
        {onEdit ? (
          <button type="button" className="view-chain-tree-edit" onClick={editHandle}>
            {' edit'}
          </button>
        ) : null}
      </span>
    )
  }

  return (
    <span
      className={
        incomplete
          ? 'view-chain-tree-label view-chain-tree-incomplete move-san-unplayed'
          : 'view-chain-tree-label'
      }
    >
      <span className="view-chain-tree-expand" onClick={expandHandle}>
        {mark}
      </span>
      <span className="view-chain-tree-opponent">
        <span className="view-chain-tree-move">
          {moves[0]}
          {opponentGames != null || moves[1] ? ' ' : ''}
        </span>
        {opponentGames != null ? (
          <span className="view-chain-tree-games move-san-unplayed">
            {`*${opponentGames}`}
            {moves[1] ? ' ' : ''}
          </span>
        ) : null}
      </span>
      <span className="view-chain-tree-move">{moves[1] ?? ''}</span>
      {onEdit ? (
        <button type="button" className="view-chain-tree-edit" onClick={editHandle}>
          {' edit'}
        </button>
      ) : null}
    </span>
  )
}
