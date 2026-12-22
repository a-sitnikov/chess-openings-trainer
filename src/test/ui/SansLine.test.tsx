import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SansLine } from 'src/ui/SansLine'

afterEach(() => {
  cleanup()
})

describe('SansLine', () => {
  it('renders numbered SAN like the editor move line', () => {
    render(<SansLine sans={['d4', 'd5', 'c4']} />)

    expect(screen.getByText('1.', { exact: false })).toHaveClass('move-no')
    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.getByText('d5')).toHaveClass('move-san')
    expect(screen.getByText('2.', { exact: false })).toHaveClass('move-no')
    expect(screen.getByText('c4')).toHaveClass('move-san')
  })

  it('uses start ellipsis on a single line', () => {
    const { container } = render(<SansLine sans={['d4', 'd5', 'c4']} />)

    expect(container.firstChild).toHaveClass('sans-line')
    expect(container.firstChild).not.toHaveClass('sans-line-multiline')
    expect(container.querySelector('.sans-line > span')).not.toBeNull()
  })

  it('wraps without start ellipsis when multiline', () => {
    const { container } = render(<SansLine sans={['d4', 'd5', 'c4']} multiline />)

    expect(container.firstChild).toHaveClass('sans-line')
    expect(container.firstChild).toHaveClass('sans-line-multiline')
  })

  it('accepts a className for font size', () => {
    const { container } = render(<SansLine sans={['d4']} className="sans-line-sm" />)

    expect(container.firstChild).toHaveClass('sans-line')
    expect(container.firstChild).toHaveClass('sans-line-sm')
  })

  it('keeps SAN letters so Noto Chess can draw figurines', () => {
    render(<SansLine sans={['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O']} />)

    expect(screen.getByText('Nf3')).toHaveClass('move-san')
    expect(screen.getByText('Nc6')).toHaveClass('move-san')
    expect(screen.getByText('Bb5')).toHaveClass('move-san')
    expect(screen.getByText('Bxc6')).toHaveClass('move-san')
    expect(screen.getByText('O-O')).toHaveClass('move-san')
  })

  it('keeps the promotion piece letter for Noto Chess', () => {
    render(<SansLine sans={['e8=Q']} />)

    expect(screen.getByText('e8=Q')).toHaveClass('move-san')
  })

  it('keeps the current look when counts are omitted', () => {
    render(<SansLine sans={['d4', 'd5', 'c4']} />)

    expect(screen.getByText('d4')).toHaveClass('move-san')
    expect(screen.getByText('d4')).not.toHaveClass('move-san-start')
    expect(screen.getByText('d4')).not.toHaveClass('move-san-unplayed')
    expect(screen.getByText('d5')).toHaveClass('move-san')
    expect(screen.getByText('c4')).toHaveClass('move-san')
  })

  it('marks only start moves when startCount is set', () => {
    render(<SansLine sans={['d4', 'd5', 'c4', 'e6']} startCount={3} />)

    expect(screen.getByText('d4')).toHaveClass('move-san-start')
    expect(screen.getByText('d4')).not.toHaveClass('move-san')
    expect(screen.getByText('d5')).toHaveClass('move-san-start')
    expect(screen.getByText('c4')).toHaveClass('move-san-start')
    expect(screen.getByText('e6')).toHaveClass('move-san')
    expect(screen.getByText('e6')).not.toHaveClass('move-san-start')
  })

  it('uses a different class for the unplayed tail than for start moves', () => {
    render(<SansLine sans={['d4', 'd5', 'c4', 'e6', 'Nc3']} startCount={3} playedCount={4} />)

    expect(screen.getByText('d4')).toHaveClass('move-san-start')
    expect(screen.getByText('c4')).toHaveClass('move-san-start')
    expect(screen.getByText('e6')).toHaveClass('move-san')
    expect(screen.getByText('Nc3')).toHaveClass('move-san-unplayed')
    expect(screen.getByText('Nc3')).not.toHaveClass('move-san')
    expect(screen.getByText('Nc3')).not.toHaveClass('move-san-start')
  })
})
