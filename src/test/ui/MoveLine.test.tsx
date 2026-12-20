import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MoveLine } from '../../ui/MoveLine'

afterEach(() => {
  cleanup()
})

describe('MoveLine', () => {
  it('renders the move SAN separately from the move number', () => {
    render(<MoveLine sans={['d4', 'd5', 'c4']} />)

    expect(screen.getByText('1.', { exact: false })).toHaveClass('move-no')
    expect(screen.getByText('1.', { exact: false }).textContent).toBe('1. ')
    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.getByText('d5')).toHaveClass('move-san')
    expect(screen.getByText('2.', { exact: false })).toHaveClass('move-no')
    expect(screen.getByText('2.', { exact: false }).textContent).toBe('2. ')
    expect(screen.getByText('c4')).toHaveClass('move-san')
    expect(screen.getByText('c4')).not.toHaveClass('current-move')
  })
})
