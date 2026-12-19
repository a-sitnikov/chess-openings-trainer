export type PageScreen = 'list' | 'edit' | 'view' | 'train'

export const APP_NAME = 'Chess Openings Trainer'

const PAGE_SCREENS = new Set<PageScreen>(['edit', 'view', 'train'])

const PAGE_TITLES: Record<PageScreen, string> = {
  list: 'Repertoires',
  edit: 'Edit',
  view: 'View',
  train: 'Train',
}

export function pageTitle(screen: PageScreen): string {
  return `${PAGE_TITLES[screen]} - ${APP_NAME}`
}

export function navTitle(screen: PageScreen): string {
  return `${APP_NAME}: ${PAGE_TITLES[screen]}`
}

export function pagePath(screen: PageScreen, id?: string, sans: string[] = []): string {
  if (screen === 'list' || !id) return '/'
  const path = `/${screen}/${id}`
  if (screen !== 'edit' || sans.length === 0) return path
  return `${path}?line=${encodeURIComponent(sans.join(','))}`
}

export function parsePagePath(path: string): { screen: PageScreen; id: string | null } {
  const parts = path.split('?')[0]?.split('/').filter(Boolean) ?? []
  if (parts.length === 2 && parts[1] && (parts[0] === 'create' || PAGE_SCREENS.has(parts[0] as PageScreen))) {
    return { screen: parts[0] === 'create' ? 'edit' : (parts[0] as PageScreen), id: parts[1] }
  }
  return { screen: 'list', id: null }
}

export function parseEditLine(search: string): string[] {
  const query = search.startsWith('?') ? search.slice(1) : search
  const line = new URLSearchParams(query).get('line')
  if (!line) return []
  return line.split(',').filter(Boolean)
}
