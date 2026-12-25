import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { strToU8, zipSync } from 'fflate'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { createChain, createRepertoire } from '../utils/repertoire/chains'
import { clearAppStore } from '../utils/storage/db'
import { listRepertoires, putChain, putRepertoire } from '../utils/storage/local'
import { renderUi } from './render'

vi.mock('../ui/Board', () => ({
  Board: () => <div data-testid="board" />,
}))

vi.mock('../utils/engine/stockfish', () => ({
  ENGINE_NAME: 'Stockfish',
  getEngine: () => ({
    bestMove: async () => 'g8f6',
    rankMoves: async () => [],
  }),
}))

vi.mock('../utils/explorer/lichess', () => ({
  fetchMostPlayed: async () => [],
}))

vi.mock('../utils/explorer/openingName', () => ({
  fetchOpeningName: async () => null,
}))

afterEach(() => {
  cleanup()
})

describe('App page titles', () => {
  beforeEach(async () => {
    await clearAppStore()
    window.history.replaceState({}, '', '/')
    document.title = 'Chess Openings Trainer'
  })

  it('sets the list page title to Chess Openings Trainer', async () => {
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
    })

    expect(document.title).toBe('Chess Openings Trainer')
    expect(screen.queryByRole('button', { name: 'Toggle navigation' })).not.toBeInTheDocument()
  })

  it('opens the settings page with export and import buttons', async () => {
    window.history.replaceState({}, '', '/settings')
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Import / Export' })).toBeInTheDocument()
    })

    expect(document.title).toBe('Settings - Chess Openings Trainer')
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Open settings' })[0]).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('button', { name: 'Export' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
    expect(screen.getByRole('heading', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Light' })).toBeEnabled()
  })

  it('sets edit, view, and train titles from the current page', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)

    window.history.replaceState({}, '', `/edit/${repertoire.id}`)
    const edit = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: "Queen's Gambit" })).toBeEnabled()
    })
    expect(screen.queryByRole('link', { name: 'Create' })).not.toBeInTheDocument()
    expect(document.title).toBe('Edit - Chess Openings Trainer')
    expect(screen.queryByRole('link', { name: 'Repertoires' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    edit.unmount()

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    const view = renderUi(<App />)
    await waitFor(() => {
      expect(screen.getByText('No saved chains yet.')).toBeInTheDocument()
    })
    expect(screen.queryByRole('link', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Repertoires' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'View' })).not.toBeInTheDocument()
    expect(document.title).toBe('View - Chess Openings Trainer')
    view.unmount()

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)
    await waitFor(() => {
      expect(document.title).toBe('Train - Chess Openings Trainer')
    })
    expect(screen.queryAllByRole('link', { name: 'Train' })).toHaveLength(0)
  })

  it('opens the create page from the list and goes to edit after save', async () => {
    const user = userEvent.setup()
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Create' })).toBeInTheDocument()
    })

    await user.click(screen.getByRole('link', { name: 'Create' }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/create')
    })
    expect(document.title).toBe('Create - Chess Openings Trainer')
    expect(screen.getByLabelText('Name')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), "Queen's Gambit")
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(window.location.pathname).toMatch(/^\/edit\//)
    })
    expect(document.title).toBe('Edit - Chess Openings Trainer')
    expect(await screen.findByText("Queen's Gambit")).toBeInTheDocument()
  })

  it('returns to the list from the create Cancel button without saving', async () => {
    const user = userEvent.setup()
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Create' })).toBeInTheDocument()
    })

    await user.click(screen.getByRole('link', { name: 'Create' }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/create')
    })

    await user.type(screen.getByLabelText('Name'), "Queen's Gambit")
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
    })
    expect(document.title).toBe('Chess Openings Trainer')
    expect(screen.getByRole('link', { name: 'Create' })).toBeInTheDocument()
    expect(
      screen.queryByText(
        (_, element) =>
          element?.classList.contains('list-repertoire-title') === true &&
          element.textContent === "Queen's Gambit, white",
      ),
    ).not.toBeInTheDocument()
    expect(await listRepertoires()).toEqual([])
  })

  it('opens edit on the current train chain at its last move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6']))

    window.history.replaceState({}, '', `/train/${repertoire.id}`)
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Edit' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/edit/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=e6-Nc3-Nf6')
    expect(screen.getByText('Nf6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })

  it('opens edit on the view chain chosen from the menu at its last move', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3', 'Nf6']))

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    renderUi(<App />)

    expect(await screen.findByText('Nf6')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Chain actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/edit/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=e6-Nc3-Nf6')
    expect(screen.getByText('Nf6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
  })

  it('opens train on the view chain chosen from the menu', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))
    await putChain(createChain(repertoire.id, repertoire.startSans, ['c6', 'Nc3']))

    window.history.replaceState({}, '', `/view/${repertoire.id}`)
    renderUi(<App />)

    expect(await screen.findByText('c6')).toBeInTheDocument()
    await user.click(
      within(screen.getByText('c6').closest('.view-position-card') as HTMLElement).getByRole(
        'button',
        { name: 'Chain actions' },
      ),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Train' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/train/${repertoire.id}`)
    })
    expect(window.location.search).toBe('?line=c6-Nc3')
    expect(await screen.findByText('c6', { selector: '.move-san' })).toHaveClass('move-san')
  })

  it('opens edit from a mixed-case url line', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    window.history.replaceState({}, '', `/edit/${repertoire.id}?line=E6-nC3`)
    renderUi(<App />)

    expect(await screen.findByText('Nc3', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.getByText('e6', { selector: '.edit-line .move-san' })).toHaveClass('move-san')
    expect(screen.queryByText('Illegal move in line')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
  })

  it('renames a repertoire from the editor and shows the new name on the list', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)

    window.history.replaceState({}, '', `/edit/${repertoire.id}`)
    renderUi(<App />)

    await user.click(await screen.findByRole('button', { name: "Queen's Gambit" }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Slav Defense')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByRole('button', { name: 'Slav Defense' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Chess Openings Trainer' }))
    expect(
      await screen.findByText(
        (_, element) =>
          element?.classList.contains('list-repertoire-title') === true &&
          element.textContent === 'Slav Defense, white',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        (_, element) =>
          element?.classList.contains('list-repertoire-title') === true &&
          element.textContent === "Queen's Gambit, white",
      ),
    ).not.toBeInTheDocument()
    expect((await listRepertoires())[0]?.name).toBe('Slav Defense')
  })

  it('shows the stored chain total on the list', async () => {
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    await putRepertoire(repertoire)
    await putChain(createChain(repertoire.id, repertoire.startSans, ['e6', 'Nc3']))

    renderUi(<App />)

    expect(await screen.findByText('total 1 · due 0 · new 0')).toBeInTheDocument()
    expect((await listRepertoires())[0]?.total).toBe(1)
  })

  it('opens the import preview from a valid zip and returns to the list after import', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const zip = zipSync({
      'repertoire.json': strToU8(JSON.stringify({ repertoires: [repertoire], chains: [] })),
    })

    window.history.replaceState({}, '', '/settings')
    renderUi(<App />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
    })

    await user.upload(
      screen.getByLabelText('Import zip'),
      new File([zip], 'data.zip', { type: 'application/zip' }),
    )

    expect(await screen.findByRole('checkbox', { name: 'Repertoire' })).toBeChecked()
    expect(document.title).toBe('Import - Chess Openings Trainer')

    await user.click(screen.getByRole('button', { name: 'Import' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
    })
    expect(
      screen.getByText(
        (_, element) =>
          element?.classList.contains('list-repertoire-title') === true &&
          element.textContent === "Queen's Gambit, white",
      ),
    ).toBeInTheDocument()
  })

  it('returns to settings from the import Cancel button', async () => {
    const user = userEvent.setup()
    const repertoire = createRepertoire({
      name: "Queen's Gambit",
      color: 'white',
      startSans: ['d4', 'd5', 'c4'],
    })
    const zip = zipSync({
      'repertoire.json': strToU8(JSON.stringify({ repertoires: [repertoire], chains: [] })),
    })

    window.history.replaceState({}, '', '/settings')
    renderUi(<App />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
    })

    await user.upload(
      screen.getByLabelText('Import zip'),
      new File([zip], 'data.zip', { type: 'application/zip' }),
    )

    expect(await screen.findByRole('checkbox', { name: 'Repertoire' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(await screen.findByRole('heading', { name: 'Import / Export' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/settings')
  })

  it('redirects /import to settings when there is no payload', async () => {
    window.history.replaceState({}, '', '/import')
    renderUi(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Import / Export' })).toBeInTheDocument()
    })
  })
})

describe('App Yandex OAuth return', () => {
  beforeEach(async () => {
    await clearAppStore()
    sessionStorage.clear()
    window.history.replaceState(
      {},
      '',
      '/?code=oauth-code&state=oauth-state&cid=keep-me',
    )
    sessionStorage.setItem(
      'openings-trainer:yandex:pkce',
      JSON.stringify({ verifier: 'verifier-1', state: 'oauth-state' }),
    )
    vi.stubGlobal('fetch', vi.fn(abortableYandexConnectFetch))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the connected Yandex account after a Strict Mode remount', async () => {
    renderUi(
      <StrictMode>
        <App />
      </StrictMode>,
    )

    expect(await screen.findByText('Alice')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Yandex' })).not.toBeInTheDocument()
  })
})

describe('App Google OAuth return', () => {
  beforeEach(async () => {
    await clearAppStore()
    sessionStorage.clear()
    window.history.replaceState({}, '', '/#access_token=token-1&state=oauth-state&token_type=Bearer')
    sessionStorage.setItem(
      'openings-trainer:google:oauth',
      JSON.stringify({ state: 'oauth-state' }),
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url === 'https://www.googleapis.com/oauth2/v3/userinfo') {
          return jsonResponse({ name: 'Alice', email: 'alice@example.com' })
        }
        throw new Error(`Unexpected fetch: ${url}`)
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the connected Google account after OAuth return', async () => {
    renderUi(<App />)

    expect(await screen.findByText('Alice')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Google' })).not.toBeInTheDocument()
  })
})

function abortableYandexConnectFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const signal = init?.signal
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const timer = window.setTimeout(() => {
      const url = String(input)
      if (url === 'https://oauth.yandex.ru/token') {
        resolve(jsonResponse({ access_token: 'token-1' }))
        return
      }
      if (url === 'https://login.yandex.ru/info?format=json') {
        resolve(jsonResponse({ display_name: 'Alice', login: 'alice' }))
        return
      }
      reject(new Error(`Unexpected fetch: ${url}`))
    }, 20)
    signal?.addEventListener('abort', () => {
      window.clearTimeout(timer)
      reject(abortError())
    })
  })
}

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response
}

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}
