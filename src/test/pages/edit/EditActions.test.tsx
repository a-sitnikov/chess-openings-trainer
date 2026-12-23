import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EditActions } from 'src/pages/edit/EditActions'
import { BoardStoreProvider } from 'src/ui/BoardStoreProvider'
import { createBoardStore } from 'src/utils/board/createBoardStore'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import { listChains, putChain, putRepertoire } from 'src/utils/storage/local'
import { renderUi } from 'src/test/render'

function whiteRepertoire() {
  return createRepertoire({
    name: "Queen's Gambit",
    color: 'white',
    startSans: [],
  })
}

function renderActions({
  repertoire = whiteRepertoire(),
  cards = {},
  chains = [],
  chain = null,
  line = [],
  ply,
  setChains = vi.fn(),
  onChainChange = vi.fn(),
  onSave = vi.fn(),
}: {
  repertoire?: RepertoireMeta
  cards?: Record<string, SrsCard>
  chains?: Chain[]
  chain?: Chain | null
  line?: string[]
  ply?: number
  setChains?: (chains: Chain[]) => void
  onChainChange?: (chain: Chain) => void
  onSave?: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
} = {}) {
  const store = createBoardStore({
    startSans: repertoire.startSans,
    line,
    ply,
  })

  renderUi(
    <BoardStoreProvider store={store}>
      <EditActions
        repertoire={repertoire}
        cards={cards}
        chains={chains}
        setChains={setChains}
        chain={chain}
        onChainChange={onChainChange}
        onSave={onSave}
      />
    </BoardStoreProvider>,
  )

  return store
}

beforeEach(async () => {
  await clearAppStore()
})

afterEach(() => {
  cleanup()
})

describe('EditActions', () => {
  it('moves the board back and forward', async () => {
    const user = userEvent.setup()
    const store = renderActions({ line: ['e4', 'e5'], ply: 1 })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(store.getState().sans).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Forward' }))
    expect(store.getState().sans).toEqual(['e4'])
  })

  it('disables Back and Forward when those moves are unavailable', () => {
    renderActions()

    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Forward' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Create new' })).toBeDisabled()
  })

  it('creates a new chain from the current line', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const onSave = vi.fn()
    const onChainChange = vi.fn()
    const setChains = vi.fn()
    await putRepertoire(repertoire)

    renderActions({
      repertoire,
      line: ['e4', 'e5'],
      onSave,
      onChainChange,
      setChains,
    })

    await user.click(screen.getByRole('button', { name: 'Create new' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(1)
      expect(stored[0]?.sans).toBe('e4 e5 ')
    })
    expect(onChainChange).toHaveBeenCalledTimes(1)
    expect(setChains).toHaveBeenCalledTimes(1)
    expect(onSave).toHaveBeenCalled()
  })

  it('labels the save button Update when the current chain can grow', () => {
    const repertoire = whiteRepertoire()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e4'])

    renderActions({
      repertoire,
      chain,
      chains: [chain],
      line: ['e4', 'e5'],
    })

    expect(screen.getByRole('button', { name: 'Update' })).toBeEnabled()
  })

  it('updates the current chain and keeps the new line', async () => {
    const user = userEvent.setup()
    const repertoire = whiteRepertoire()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e4'])
    const onSave = vi.fn()
    await putRepertoire(repertoire)
    await putChain(chain)

    renderActions({
      repertoire,
      chain,
      chains: [chain],
      line: ['e4', 'e5'],
      onSave,
    })

    await user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(async () => {
      const stored = await listChains(repertoire.id)
      expect(stored).toHaveLength(1)
      expect(stored[0]?.sans).toBe('e4 e5 ')
    })
    expect(onSave).toHaveBeenCalled()
  })

  it('disables the save button and labels it Saved', () => {
    const repertoire = whiteRepertoire()
    const chain = createChain(repertoire.id, repertoire.startSans, ['e4', 'e5'])

    renderActions({
      repertoire,
      chain,
      chains: [chain],
      line: ['e4', 'e5'],
    })

    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('keeps every action button in one group', () => {
    renderActions({ line: ['e4'] })

    const back = screen.getByRole('button', { name: 'Back' })
    const group = back.closest('.edit-actions')

    expect(group).toContainElement(screen.getByRole('button', { name: 'Forward' }))
    expect(group).toContainElement(screen.getByRole('button', { name: 'Create new' }))
  })
})
