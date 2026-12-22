import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useMediaQuery } from 'src/utils/hooks/useMediaQuery'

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

function Probe({ query }: { query: string }) {
  return <div>{useMediaQuery(query) ? 'matches' : 'no match'}</div>
}

describe('useMediaQuery', () => {
  it('returns whether the query currently matches', () => {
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

    render(<Probe query="(max-width: 860px)" />)
    expect(screen.getByText('matches')).toBeInTheDocument()
  })
})
