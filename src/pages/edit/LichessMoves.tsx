import { Group, Loader, Text } from '@mantine/core'
import type { ExplorerMove } from 'src/utils/explorer/lichess'
import { MoveChip } from './MoveChip'

interface IProps {
  explorerMoves: ExplorerMove[]
  explorerBusy: boolean
  evalBySan: Map<string, string>
  currentMove: string | undefined
  repertoireMoves: Set<string>
  onHoverSan: (san: string | null) => void
}

export function LichessMoves({
  explorerMoves,
  explorerBusy,
  evalBySan,
  currentMove,
  repertoireMoves,
  onHoverSan,
}: IProps) {
  return (
    <>
      <Text c="dimmed" size="sm">
        Lichess
      </Text>
      <Group gap="xs">
        {explorerBusy ? (
          <Loader size="sm" aria-label="Loading Lichess moves" />
        ) : (
          explorerMoves.map((move) => (
            <MoveChip
              key={move.uci}
              san={move.san}
              evalText={evalBySan.get(move.san)}
              games={move.games}
              currentMove={currentMove}
              repertoireMoves={repertoireMoves}
              onHoverSan={onHoverSan}
            />
          ))
        )}
      </Group>
    </>
  )
}
