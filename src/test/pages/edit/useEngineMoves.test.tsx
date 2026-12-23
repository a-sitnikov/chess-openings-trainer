import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useEngineMoves } from 'src/pages/edit/hooks/useEngineMoves'
import type { EngineMove } from 'src/utils/engine/types'
import { saveEngineSettings } from 'src/utils/engine/settings'
import { clearAppStore } from 'src/utils/storage/db'
import { Wrapper } from 'src/test/mantine'

const { rankMoves } = vi.hoisted(() => ({
  rankMoves: vi.fn(async (_fen?: string, _multipv?: number, _depth?: number): Promise<EngineMove[]> => []),
}))

vi.mock('src/utils/engine/stockfish', () => ({
  getEngine: () => ({
    rankMoves,
  }),
}))

function Probe({ fen }: { fen: string }) {
  const rankedMoves = useEngineMoves(fen)
  return <div>{rankedMoves.map((move) => move.san).join(' ')}</div>
}

beforeEach(async () => {
  await clearAppStore()
  rankMoves.mockReset()
  rankMoves.mockResolvedValue([])
})

afterEach(() => {
  cleanup()
})

describe('useEngineMoves', () => {
  it('ranks moves with the default engine depth and move count', async () => {
    rankMoves.mockResolvedValue([{ san: 'e4', uci: 'e2e4', rank: 1, evalText: '+0.3' }])

    render(<Probe fen="start-fen" />, { wrapper: Wrapper })

    expect(await screen.findByText('e4')).toBeInTheDocument()
    expect(rankMoves).toHaveBeenCalledWith('start-fen', 5, 12)
  })

  it('ranks moves with saved engine depth and move count', async () => {
    await saveEngineSettings({ depth: 16, moves: 3 })
    rankMoves.mockResolvedValue([{ san: 'd4', uci: 'd2d4', rank: 1, evalText: '+0.2' }])

    render(<Probe fen="start-fen" />, { wrapper: Wrapper })

    expect(await screen.findByText('d4')).toBeInTheDocument()
    expect(rankMoves).toHaveBeenCalledWith('start-fen', 3, 16)
  })

  it('drops ranked moves from the previous fen', async () => {
    rankMoves.mockImplementation(async (fen = '') => {
      if (fen === 'first-fen') {
        return [{ san: 'e4', uci: 'e2e4', rank: 1, evalText: '+0.3' }]
      }
      return [{ san: 'c5', uci: 'c7c5', rank: 1, evalText: '-0.3' }]
    })

    const { rerender } = render(<Probe fen="first-fen" />, { wrapper: Wrapper })
    expect(await screen.findByText('e4')).toBeInTheDocument()

    rerender(<Probe fen="second-fen" />)
    expect(screen.queryByText('e4')).not.toBeInTheDocument()
    expect(await screen.findByText('c5')).toBeInTheDocument()

    await waitFor(() => {
      expect(rankMoves).toHaveBeenCalledWith('second-fen', 5, 12)
    })
  })
})
