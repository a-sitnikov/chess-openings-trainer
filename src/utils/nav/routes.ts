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

export function pagePath(screen: PageScreen, id?: string): string {
  if (screen === 'list' || !id) return '/'
  return `/${screen}/${id}`
}

export function parsePagePath(path: string): { screen: PageScreen; id: string | null } {
  const parts = path.split('/').filter(Boolean)
  if (parts.length === 2 && parts[1] && (parts[0] === 'create' || PAGE_SCREENS.has(parts[0] as PageScreen))) {
    return { screen: parts[0] === 'create' ? 'edit' : (parts[0] as PageScreen), id: parts[1] }
  }
  return { screen: 'list', id: null }
}
