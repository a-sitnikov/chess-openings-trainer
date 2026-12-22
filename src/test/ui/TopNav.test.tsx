import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderUi } from '../render'
import { TopNav } from 'src/ui/TopNav'

afterEach(() => {
  cleanup()
})

describe('TopNav', () => {
  it('shows the app header with URL links for each page', () => {
    renderUi(<TopNav />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' }).querySelector('.nav-logo-mark')).toHaveAttribute(
      'src',
      '/logo.svg',
    )
    expect(screen.queryByRole('link', { name: 'Repertoires' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Toggle navigation' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'Open settings' })) {
      expect(link).toHaveAttribute('href', '/settings')
    }
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'View' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Train' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Train' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Toggle color scheme' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Light' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Dark' })).not.toBeInTheDocument()
  })

  it('keeps the settings gear available without a Settings nav item', () => {
    renderUi(<TopNav />)

    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'Open settings' })) {
      expect(link).toHaveAttribute('href', '/settings')
    }
  })

  it('keeps the app name in the nav heading', () => {
    renderUi(<TopNav />)

    expect(screen.getByRole('heading', { name: 'Chess Openings Trainer' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chess Openings Trainer' })).toHaveAttribute('href', '/')
  })
})
