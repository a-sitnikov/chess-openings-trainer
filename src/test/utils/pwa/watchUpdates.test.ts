import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchServiceWorkerUpdates } from 'src/utils/pwa/watchUpdates'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('watchServiceWorkerUpdates', () => {
  it('checks for a new service worker on an interval and when the tab is visible', () => {
    vi.useFakeTimers()
    const update = vi.fn(async () => undefined)
    const registration = { update } as unknown as ServiceWorkerRegistration

    watchServiceWorkerUpdates(registration)

    vi.advanceTimersByTime(60 * 60 * 1000)
    expect(update).toHaveBeenCalledTimes(1)

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(update).toHaveBeenCalledTimes(2)
  })
})
