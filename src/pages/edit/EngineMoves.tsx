import { Group, Text } from '@mantine/core'
import { ENGINE_NAME } from 'src/utils/engine/stockfish'
import type { EngineMove } from 'src/utils/engine/types'
import type { ExplorerMove } from 'src/utils/explorer/lichess'
import { MoveChip } from './MoveChip'

interface IProps {
  rankedMoves: EngineMove[]
  explorerMoves: ExplorerMove[]
  currentMove: string | undefined
  repertoireMoves: Set<string>
  onHoverSan: (san: string | null) => void
}

export function EngineMoves({
  rankedMoves,
  explorerMoves,
  currentMove,
  repertoireMoves,
  onHoverSan,
}: IProps) {
  return (
    <>
      <Text c="dimmed" size="sm">
        {ENGINE_NAME}
      </Text>
      <Group gap="xs" mih={24}>
        {rankedMoves.map((move) => (
          <MoveChip
            key={move.uci}
            rank={move.rank}
            san={move.san}
            evalText={move.evalText}
            games={explorerMoves.find((explorerMove) => explorerMove.san === move.san)?.games}
            currentMove={currentMove}
            repertoireMoves={repertoireMoves}
            onHoverSan={onHoverSan}
          />
        ))}
      </Group>
    </>
  )
}
