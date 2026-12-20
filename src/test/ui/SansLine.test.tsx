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
})
