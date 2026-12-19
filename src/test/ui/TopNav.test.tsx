import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderUi } from '../render'
import { TopNav } from '../../ui/TopNav'

afterEach(() => {
  cleanup()
})

describe('TopNav', () => {
  it('shows the app header with URL links for each page', () => {
    renderUi(<TopNav screen="list" repertoireId="rep-1" />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer: Repertoires' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/edit/rep-1')
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/view/rep-1')
    expect(screen.getByRole('link', { name: 'Train' })).toHaveAttribute('href', '/train/rep-1')
    expect(screen.getByRole('button', { name: 'Toggle color scheme' })).toBeInTheDocument()
  })

  it('disables repertoire screens until a repertoire can be opened', () => {
    renderUi(<TopNav screen="list" repertoireId={null} />)

    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'View' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Train' })).toBeDisabled()
  })

  it('shows the current page title in the nav heading', () => {
    renderUi(<TopNav screen="edit" repertoireId="rep-1" />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer: Edit' })).toBeInTheDocument()
  })
})
