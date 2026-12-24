import { useMemo, useState, type CSSProperties } from 'react'
import {
  getTreeExpandedState,
  Stack,
  Tree,
  useTree,
  type RenderTreeNodePayload,
  type TreeExpandedState,
  type TreeNodeData,
} from '@mantine/core'
import {
  buildChainTree,
  chainTreeLevels,
  opponentMoveFens,
  type ChainTreeLevel,
  type ChainTreeNode,
} from 'src/utils/repertoire/chainTree'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { ChainTreeLabel } from './ChainTreeLabel'
import { ChainTreeLevelButtons } from './ChainTreeLevelButtons'
import { useOpponentMostPlayed } from './hooks/useOpponentMostPlayed'

interface IProps {
  repertoire: RepertoireMeta
  chains: Chain[]
  onEdit: (sans: string[]) => void
}

export function ChainTree({ repertoire, chains, onEdit }: IProps) {
  const mostPlayedByFen = useOpponentMostPlayed(opponentMoveFens(repertoire, chains))
  const { data, firstMoveChars, secondMoveChars, nodesByValue, levels } = useMemo(() => {
    const root = buildChainTree(repertoire, chains, mostPlayedByFen)
    return {
      data: [toTreeData(root)],
      firstMoveChars: Math.max(maxFirstMoveChars(root), 1),
      secondMoveChars: Math.max(maxSecondMoveChars(root), 1),
      nodesByValue: indexChainTree(root),
      levels: chainTreeLevels(repertoire.startSans, root),
    }
  }, [repertoire, chains, mostPlayedByFen])
  const [snapshot, setSnapshot] = useState(data)
  const [shownMove, setShownMove] = useState(() => levels.at(-1)?.moveNumber)
  const [expandedState, setExpandedState] = useState(() => getTreeExpandedState(data, '*'))
  const [restore, setRestore] = useState<{
    expandedState: TreeExpandedState
    shownMove: number | undefined
  } | null>(null)
  const tree = useTree({
    expandedState,
    onExpandedStateChange: setExpandedState,
  })

  if (snapshot !== data) {
    setSnapshot(data)
    setShownMove(levels.at(-1)?.moveNumber)
    setExpandedState(getTreeExpandedState(data, '*'))
    setRestore(null)
  }

  function renderNodeHandle(payload: RenderTreeNodePayload) {
    const node = nodesByValue.get(payload.node.value)
    if (!node) return null
    const nodeSans = node.sans
    const nodeValue = node.value

    function editHandle() {
      onEdit(nodeSans)
    }

    function expandHandle() {
      tree.toggleExpanded(nodeValue)
    }

    return (
      <div {...payload.elementProps}>
        <ChainTreeLabel
          moves={node.moves}
          expandable={payload.hasChildren}
          expanded={payload.expanded}
          incomplete={node.incomplete}
          opponentGames={node.opponentGames}
          root={node.value === 'start'}
          onEdit={
            node.value === 'start' || (!node.incomplete && node.moves.length === 2)
              ? editHandle
              : undefined
          }
          onToggleExpand={payload.hasChildren ? expandHandle : undefined}
        />
      </div>
    )
  }

  function showLevelHandle(moveNumber: number) {
    if (shownMove === moveNumber && restore) {
      setExpandedState(restore.expandedState)
      setShownMove(restore.shownMove)
      setRestore(null)
      return
    }
    setRestore({ expandedState, shownMove })
    setShownMove(moveNumber)
    setExpandedState(expandedStateForMove(levels, moveNumber))
  }

  return (
    <Stack gap="xs">
      {levels.length > 0 ? (
        <ChainTreeLevelButtons levels={levels} onShow={showLevelHandle} />
      ) : null}
      <Tree
        className="view-chain-tree"
        data={data}
        tree={tree}
        withLines
        renderNode={renderNodeHandle}
        style={
          {
            '--chain-tree-first-move': `${firstMoveChars}ch`,
            '--chain-tree-second-move': `${secondMoveChars}ch`,
          } as CSSProperties
        }
      />
    </Stack>
  )
}

function expandedStateForMove(
  levels: ChainTreeLevel[],
  moveNumber: number,
): Record<string, boolean> {
  const next: Record<string, boolean> = {}
  for (const level of levels) {
    for (const value of level.parentValues) next[value] = level.moveNumber <= moveNumber
  }
  return next
}

function toTreeData(node: ChainTreeNode): TreeNodeData {
  return {
    value: node.value,
    label: node.label,
    children: node.children.map(toTreeData),
  }
}

function indexChainTree(
  node: ChainTreeNode,
  nodes = new Map<string, ChainTreeNode>(),
): Map<string, ChainTreeNode> {
  nodes.set(node.value, node)
  for (const child of node.children) indexChainTree(child, nodes)
  return nodes
}

function maxFirstMoveChars(node: ChainTreeNode, root = true): number {
  const current = root
    ? 0
    : `${node.moves[0] ?? ''}${node.opponentGames != null ? ` *${node.opponentGames}` : ''}`.length
  return node.children.reduce(
    (max, child) => Math.max(max, maxFirstMoveChars(child, false)),
    current,
  )
}

function maxSecondMoveChars(node: ChainTreeNode): number {
  const current = node.moves[1]?.length ?? 0
  return node.children.reduce(
    (max, child) => Math.max(max, maxSecondMoveChars(child)),
    current,
  )
}
