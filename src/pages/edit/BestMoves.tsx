import { Text } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import { currentChainMove, nextChainMoves } from 'src/utils/repertoire/chains'
import type { Chain } from 'src/utils/repertoire/types'
import { EngineMoves } from './EngineMoves'
import { LichessMoves } from './LichessMoves'
import { useMostPlayed } from './hooks/useMostPlayed'
import { useEngineMoves } from './hooks/useEngineMoves'

interface IProps {
  chain: Chain | null
  chains: Chain[]
  onHoverSan: (san: string | null) => void
}

export function BestMoves({ chain, chains, onHoverSan }: IProps) {
  const { sans, fen } = useContextBoardStore(
    useShallow((state) => ({
      sans: state.sans,
      fen: state.fen,
    })),
  )
  const rankedMoves = useEngineMoves(fen)
  const { explorerMoves, explorerBusy } = useMostPlayed(fen)
  const currentMove = currentChainMove(chain, sans)
  const repertoireMoves = new Set(
    nextChainMoves(chains, sans).filter((san) => san !== currentMove),
  )

  return (
    <>
      <Text fw={700}>Best moves</Text>
      <EngineMoves
        rankedMoves={rankedMoves}
        explorerMoves={explorerMoves}
        currentMove={currentMove}
        repertoireMoves={repertoireMoves}
        onHoverSan={onHoverSan}
      />
      <LichessMoves
        explorerMoves={explorerMoves}
        explorerBusy={explorerBusy}
        evalBySan={new Map(rankedMoves.map((move) => [move.san, move.evalText]))}
        currentMove={currentMove}
        repertoireMoves={repertoireMoves}
        onHoverSan={onHoverSan}
      />
    </>
  )
}
