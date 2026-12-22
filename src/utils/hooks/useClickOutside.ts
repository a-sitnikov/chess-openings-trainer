import { useEffect, type RefObject } from 'react'

export function useClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onOutside: (event: PointerEvent) => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return

    function pointerHandle(event: PointerEvent) {
      if (!(event.target instanceof Node) || ref.current?.contains(event.target)) return
      onOutside(event)
    }

    document.addEventListener('pointerdown', pointerHandle)
    return () => document.removeEventListener('pointerdown', pointerHandle)
  }, [enabled, onOutside, ref])
}
