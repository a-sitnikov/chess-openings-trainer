import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImportScreen } from 'src/pages/import/ImportScreen'
import { createChain, createRepertoire } from 'src/utils/repertoire/chains'
import { createCard } from 'src/utils/srs/schedule'
import { clearAppStore } from 'src/utils/storage/db'
import { putChain, putRepertoire } from 'src/utils/storage/local'
import { renderUi } from 'src/test/render'

afterEach(() => {
  cleanup()
})

describe('ImportScreen', () => {
  beforeEach(async () => {
    await clearAppStore()
  })

  it('shows dataset checkboxes, chain diffs, and a new badge', async () => {
    const local = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const localChain = createChain(local.id, local.startSans, ['e6', 'Nc3'])
    await putRepertoire(local)
    await putChain(localChain)

    const importedNew = createRepertoire({
      name: 'Sicilian',
      color: 'black',
      startSans: ['e4', 'c5'],
    })
    const added = createChain(local.id, local.startSans, ['Nf6', 'Nc3'])

    renderUi(
      <ImportScreen
        payload={{
          repertoire: {
            repertoires: [local, importedNew],
            chains: [localChain, added],
          },
          trainProgress: {
            cards: {
              [local.id]: { [localChain.sans]: { ...createCard(localChain.sans, 10), rank: 2 } },
            },
            stats: { misses: 0, failedRetries: 0, solves: 0, hints: 0 },
          },
        }}
        repertoires={[local]}
        cardsByRep={{}}
        onImport={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(await screen.findByRole('checkbox', { name: 'Train progress' })).toBeChecked()
    expect(
      screen.getByText('cards 1 · repertoires 1 · misses 0 · failed retries 0 · solves 0 · hints 0'),
    ).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Repertoire' })).toBeChecked()
    expect(screen.getByText('repertoires 2 · chains 2')).toBeInTheDocument()
    expect(screen.getByText("Queen's Gambit, white")).toBeInTheDocument()
    expect(await screen.findByText('edited: 0, new: 1')).toBeInTheDocument()
    expect(screen.getByText('new')).toBeInTheDocument()
    expect(screen.getByText('Sicilian, black')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
  })

  it('hides the repertoire list when Repertoire is unchecked and disables Import when nothing is selected', async () => {
    const user = userEvent.setup()
    const local = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4'],
    })

    renderUi(
      <ImportScreen
        payload={{
          repertoire: { repertoires: [local], chains: [] },
          trainProgress: {
            cards: {},
            stats: { misses: 0, failedRetries: 0, solves: 0, hints: 0 },
          },
        }}
        repertoires={[]}
        cardsByRep={{}}
        onImport={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Repertoire' }))
    expect(screen.queryByText("Queen's Gambit, white")).not.toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Train progress' }))
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('shows only Train progress when the zip has no repertoire file', () => {
    renderUi(
      <ImportScreen
        payload={{
          repertoire: null,
          trainProgress: {
            cards: {},
            stats: { misses: 0, failedRetries: 0, solves: 0, hints: 0 },
          },
        }}
        repertoires={[]}
        cardsByRep={{}}
        onImport={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByRole('checkbox', { name: 'Train progress' })).toBeChecked()
    expect(
      screen.getByText('cards 0 · repertoires 0 · misses 0 · failed retries 0 · solves 0 · hints 0'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Repertoire' })).not.toBeInTheDocument()
    expect(screen.queryByText(/edited:/)).not.toBeInTheDocument()
  })

  it('calls onCancel from the Cancel button', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    renderUi(
      <ImportScreen
        payload={{
          repertoire: null,
          trainProgress: {
            cards: {},
            stats: { misses: 0, failedRetries: 0, solves: 0, hints: 0 },
          },
        }}
        repertoires={[]}
        cardsByRep={{}}
        onImport={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })
})
