const UPDATE_CHECK_MS = 60 * 60 * 1000

export function watchServiceWorkerUpdates(
  registration: ServiceWorkerRegistration | undefined,
): void {
  if (!registration) return
  const swRegistration = registration

  function checkHandle() {
    void swRegistration.update()
  }

  window.setInterval(checkHandle, UPDATE_CHECK_MS)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkHandle()
  })
}
