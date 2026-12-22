import { useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)

    function changeHandle() {
      setMatches(media.matches)
    }

    changeHandle()
    media.addEventListener('change', changeHandle)
    return () => media.removeEventListener('change', changeHandle)
  }, [query])

  return matches
}
