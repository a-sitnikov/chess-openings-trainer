import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Chess } from 'chess.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CreateScreen } from 'src/pages/create/CreateScreen'
import { renderUi } from 'src/test/render'

const { fetchOpeningName } = vi.hoisted(() => ({
  fetchOpeningName: vi.fn(async (_fen?: string, _signal?: AbortSignal): Promise<string | null> => null),
}))

vi.mock('src/ui/Board', () => ({
  Board: ({
    fen,
    orientation,
    onMove,
  }: {
    fen: string
    orientation: string
    onMove?: (san: string) => void
  }) => (
    <div>
      <div data-testid="create-fen">{fen}</div>
      <div data-testid="create-orientation">{orientation}</div>
      <button type="button" onClick={() => onMove?.('d4')}>
        play d4
      </button>
      <button type="button" onClick={() => onMove?.('d5')}>
        play d5
      </button>
      <button type="button" onClick={() => onMove?.('c4')}>
        play c4
      </button>
    </div>
  ),
}))

vi.mock('src/utils/explorer/openingName', () => ({
  fetchOpeningName,
}))

const START_FEN = new Chess().fen()

afterEach(() => {
  cleanup()
  fetchOpeningName.mockReset()
  fetchOpeningName.mockResolvedValue(null)
})

describe('CreateScreen', () => {
  it('opens on the initial board with white orientation', () => {
    renderUi(<CreateScreen onSave={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByTestId('create-fen')).toHaveTextContent(START_FEN)
    expect(screen.getByTestId('create-orientation')).toHaveTextContent('white')
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'White' })).toBeChecked()
    expect(fetchOpeningName).not.toHaveBeenCalled()
  })

  it('plays start moves on the board and undoes the last move with Back', async () => {
    const user = userEvent.setup()
    renderUi(<CreateScreen onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'play d4' }))
    expect(screen.getByText('d4', { selector: '.move-san' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'play d5' }))
    expect(screen.getByText('d5', { selector: '.move-san' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.queryByText('d5', { selector: '.move-san' })).not.toBeInTheDocument()
    expect(screen.getByText('d4', { selector: '.move-san' })).toBeInTheDocument()
  })

  it('flips the board when Black is selected', async () => {
    const user = userEvent.setup()
    renderUi(<CreateScreen onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.click(screen.getByRole('radio', { name: 'Black' }))
    expect(screen.getByTestId('create-orientation')).toHaveTextContent('black')
  })

  it('shows the Lichess opening name after start moves and fills Name on click', async () => {
    const user = userEvent.setup()
    fetchOpeningName.mockResolvedValue("Queen's Gambit")
    renderUi(<CreateScreen onSave={vi.fn()} onCancel={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'play d4' }))
    await user.click(screen.getByRole('button', { name: 'play d5' }))
    await user.click(screen.getByRole('button', { name: 'play c4' }))

    expect(await screen.findByRole('button', { name: "Queen's Gambit" })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Queen's Gambit" })).toHaveClass('create-opening-name')
    expect(screen.queryByRole('button', { name: "Queen's Gambit, white" })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: "Queen's Gambit" }))
    expect(screen.getByLabelText('Name')).toHaveValue("Queen's Gambit")

    await user.click(screen.getByRole('button', { name: 'Clear name' }))
    expect(screen.getByLabelText('Name')).toHaveValue('')
  })

  it('shows a form error when Save is clicked with an empty name', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(<CreateScreen onSave={onSave} onCancel={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('saves the name, color, and start moves', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderUi(<CreateScreen onSave={onSave} onCancel={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'play d4' }))
    await user.click(screen.getByRole('button', { name: 'play d5' }))
    await user.click(screen.getByRole('button', { name: 'play c4' }))
    await user.click(screen.getByRole('radio', { name: 'Black' }))
    await user.type(screen.getByLabelText('Name'), "Queen's Gambit")
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        name: "Queen's Gambit",
        color: 'black',
        startSans: ['d4', 'd5', 'c4'],
      })
    })
  })

  it('calls onCancel from the Cancel button without saving', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onCancel = vi.fn()
    renderUi(<CreateScreen onSave={onSave} onCancel={onCancel} />)

    await user.type(screen.getByLabelText('Name'), "Queen's Gambit")
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancel).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })
})
