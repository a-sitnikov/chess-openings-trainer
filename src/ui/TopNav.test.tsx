import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TopNav } from './TopNav'

afterEach(() => {
  cleanup()
})

describe('TopNav', () => {
  it('shows the app header with URL links for each page', () => {
    render(<TopNav screen="list" repertoireId="rep-1" />)

    expect(screen.getByRole('banner')).toHaveTextContent('Chess Openings Trainer')
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Repertoires' })).toHaveClass('active')
    expect(screen.queryByRole('link', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/edit/rep-1')
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/view/rep-1')
    expect(screen.getByRole('link', { name: 'Train' })).toHaveAttribute('href', '/train/rep-1')
  })

  it('disables repertoire screens until a repertoire can be opened', () => {
    render(<TopNav screen="list" repertoireId={null} />)

    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'View' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Train' })).toBeDisabled()
  })
})
