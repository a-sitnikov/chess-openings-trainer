import type { MouseEvent } from 'react'
import { ActionIcon, Card, Menu, Stack, Text, useComputedColorScheme } from '@mantine/core'
import { Board } from '../../ui/Board'
import { MoveLine } from '../../ui/MoveLine'
import { lastMoveSquares } from '../../utils/chess/position'
import { chainMoves } from '../../utils/repertoire/chains'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'
import type { SrsCard } from '../../utils/srs/schedule'

interface IProps {
  chain: Chain
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  now: number
  onEdit: (sans: string[]) => void
  onDelete: (chain: Chain) => void
}

export function ChainCard({
  chain,
  repertoire,
  cards,
  now,
  onEdit,
  onDelete,
}: IProps) {
  const card = cards[chain.id]
  const moves = chainMoves(chain.sans)
  const lineSans = [...repertoire.startSans, ...moves]
  const due = !card || card.dueAt <= now
  const colorScheme = useComputedColorScheme('dark')
  const light = colorScheme === 'light'

  function editHandle() {
    onEdit(moves)
  }

  function menuHandle(event: MouseEvent) {
    event.stopPropagation()
  }

  function deleteHandle() {
    onDelete(chain)
  }

  return (
    <Card
      className="view-position-card"
      withBorder
      padding="sm"
      onClick={editHandle}
    >
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <ActionIcon
            className="view-chain-menu"
            variant={light ? 'default' : 'filled'}
            color={light ? 'gray' : 'dark'}
            aria-label="Chain actions"
            onClick={menuHandle}
          >
            ⋮
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown onClick={menuHandle}>
          <Menu.Item color="red" onClick={deleteHandle}>
            Delete
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Stack gap="xs">
        <Board
          fen={chain.lastFen}
          orientation={repertoire.color}
          viewOnly
          mini
          lastMove={lastMoveSquares(lineSans)}
        />
        <MoveLine sans={lineSans} lastCount={6} />
        <Text c="dimmed" size="sm">
          rank {card?.rank ?? 0} · ease {card?.ease ?? 2.5} · reps {card?.reps ?? 0} · lapses{' '}
          {card?.lapses ?? 0} · {due ? 'due' : 'later'}
        </Text>
      </Stack>
    </Card>
  )
}
