import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useIsMobile } from 'src/utils/hooks/useIsMobile'

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
})

function Probe() {
  return <div>{useIsMobile() ? 'mobile' : 'desktop'}</div>
}

describe('useIsMobile', () => {
  it('matches the 860px mobile breakpoint', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query === '(max-width: 860px)',
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    })

    render(<Probe />)
    expect(screen.getByText('mobile')).toBeInTheDocument()
  })
})
