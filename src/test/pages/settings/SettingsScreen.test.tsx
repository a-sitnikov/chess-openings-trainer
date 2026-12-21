import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsScreen } from 'src/pages/settings/SettingsScreen'
import { renderUi } from 'src/test/render'

afterEach(() => {
  cleanup()
})

describe('SettingsScreen export', () => {
  it('opens the export modal with both datasets checked', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))

    const dialog = screen.getByRole('dialog', { name: 'Export' })
    expect(screen.getByRole('heading', { name: 'Import / Export' })).toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: 'Repertoire' })).toBeChecked()
    expect(within(dialog).getByRole('checkbox', { name: 'Train progress' })).toBeChecked()
    expect(within(dialog).getByRole('button', { name: 'Export' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()
  })

  it('disables modal export when both datasets are unchecked', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))
    const dialog = screen.getByRole('dialog', { name: 'Export' })
    await user.click(within(dialog).getByRole('checkbox', { name: 'Repertoire' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Train progress' }))

    expect(within(dialog).getByRole('button', { name: 'Export' })).toBeDisabled()
  })

  it('closes the export modal on cancel', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} />)

    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog', { name: 'Export' })).not.toBeInTheDocument()
  })

  it('shows an error when the chosen zip is invalid', async () => {
    const user = userEvent.setup()
    renderUi(<SettingsScreen onImportReady={() => {}} />)

    await user.upload(
      screen.getByLabelText('Import zip'),
      new File(['not a zip'], 'bad.zip', { type: 'application/zip' }),
    )

    expect(await screen.findByText('Could not import data.')).toBeInTheDocument()
  })
})
