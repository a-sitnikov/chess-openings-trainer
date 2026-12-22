import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useClickOutside } from 'src/utils/hooks/useClickOutside'

afterEach(() => {
  cleanup()
})

function Probe({
  onOutside,
  enabled = true,
}: {
  onOutside: () => void
  enabled?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(ref, onOutside, enabled)

  return (
    <>
      <div ref={ref}>
        <button type="button">Inside</button>
      </div>
      <button type="button">Outside</button>
    </>
  )
}

describe('useClickOutside', () => {
  it('calls the handler on pointer down outside the ref', async () => {
    const user = userEvent.setup()
    const onOutside = vi.fn()
    render(<Probe onOutside={onOutside} />)

    await user.click(screen.getByRole('button', { name: 'Outside' }))

    expect(onOutside).toHaveBeenCalledTimes(1)
  })

  it('ignores pointer down inside the ref', async () => {
    const user = userEvent.setup()
    const onOutside = vi.fn()
    render(<Probe onOutside={onOutside} />)

    await user.click(screen.getByRole('button', { name: 'Inside' }))

    expect(onOutside).not.toHaveBeenCalled()
  })

  it('does not listen while disabled', async () => {
    const user = userEvent.setup()
    const onOutside = vi.fn()
    render(<Probe onOutside={onOutside} enabled={false} />)

    await user.click(screen.getByRole('button', { name: 'Outside' }))

    expect(onOutside).not.toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const onOutside = vi.fn()
    const { unmount } = render(<Probe onOutside={onOutside} />)

    unmount()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))

    expect(onOutside).not.toHaveBeenCalled()
  })
})
