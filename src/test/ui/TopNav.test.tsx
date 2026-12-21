import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderUi } from '../render'
import { TopNav } from 'src/ui/TopNav'

afterEach(() => {
  cleanup()
})

describe('TopNav', () => {
  it('shows the app header with URL links for each page', () => {
    renderUi(<TopNav screen="list" />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' }).querySelector('.nav-logo-mark')).toHaveAttribute(
      'src',
      '/logo.svg',
    )
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'View' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Train' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Train' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Toggle color scheme' })).toBeInTheDocument()
  })

  it('keeps Create available without a Train nav item', () => {
    renderUi(<TopNav screen="list" />)

    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/create')
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'View' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Train' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Train' })).not.toBeInTheDocument()
  })

  it('marks Create as the current page on the create screen', () => {
    renderUi(<TopNav screen="create" />)

    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('aria-current', 'page')
  })

  it('keeps the app name in the nav heading on other pages', () => {
    renderUi(<TopNav screen="edit" />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' })).toHaveAttribute('href', '/')
  })
})
