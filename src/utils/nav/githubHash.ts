import { useHashLocation } from 'wouter/use-hash-location'

export function hashHref(path: string): string {
  const [route = '', search] = path.replace(/^#?\/?/, '').split('?')
  return `${search === undefined ? '?' : `?${search}`}#/${route}`
}

export function useGithubHashLocation(): ReturnType<typeof useHashLocation> {
  const [location, navigate] = useHashLocation()
  return [
    location,
    (to, options) => navigate(to.includes('?') ? to : `${to}?`, options),
  ]
}

useGithubHashLocation.hrefs = hashHref
