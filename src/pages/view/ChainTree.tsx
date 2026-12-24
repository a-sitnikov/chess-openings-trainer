import { useMemo, useState, type CSSProperties } from 'react'
import {
  getTreeExpandedState,
  Tree,
  useTree,
  type RenderTreeNodePayload,
  type TreeNodeData,
} from '@mantine/core'
import { buildChainTree, opponentMoveFens, type ChainTreeNode } from 'src/utils/repertoire/chainTree'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { ChainTreeLabel } from './ChainTreeLabel'
import { useOpponentMostPlayed } from './hooks/useOpponentMostPlayed'

interface IProps {
  repertoire: RepertoireMeta
  chains: Chain[]
  onEdit: (sans: string[]) => void
}

export function ChainTree({ repertoire, chains, onEdit }: IProps) {
  const mostPlayedByFen = useOpponentMostPlayed(opponentMoveFens(repertoire, chains))
  const { data, firstMoveChars, nodesByValue } = useMemo(() => {
    const root = buildChainTree(repertoire, chains, mostPlayedByFen)
    return {
      data: [toTreeData(root)],
      firstMoveChars: Math.max(maxFirstMoveChars(root), 1),
      nodesByValue: indexChainTree(root),
    }
  }, [repertoire, chains, mostPlayedByFen])
  const [snapshot, setSnapshot] = useState(data)
  const [expandedState, setExpandedState] = useState(() => getTreeExpandedState(data, '*'))
  const tree = useTree({
    expandedState,
    onExpandedStateChange: setExpandedState,
  })

  if (snapshot !== data) {
    setSnapshot(data)
    setExpandedState((current) => ({ ...getTreeExpandedState(data, '*'), ...current }))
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
            node.value !== 'start' && !node.incomplete && node.moves.length === 2
              ? editHandle
              : undefined
          }
          onToggleExpand={payload.hasChildren ? expandHandle : undefined}
        />
      </div>
    )
  }

  return (
    <Tree
      className="view-chain-tree"
      data={data}
      tree={tree}
      withLines
      expandOnClick={false}
      renderNode={renderNodeHandle}
      style={
        {
          '--chain-tree-first-move': `${firstMoveChars}ch`,
        } as CSSProperties
      }
    />
  )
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
