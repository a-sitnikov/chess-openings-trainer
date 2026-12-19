export type PageScreen = 'list' | 'create' | 'edit' | 'view' | 'train'

const PAGE_SCREENS = new Set<PageScreen>(['create', 'edit', 'view', 'train'])

export function pagePath(screen: PageScreen, id?: string): string {
  if (screen === 'list' || !id) return '/'
  return `/${screen}/${id}`
}

export function parsePagePath(path: string): { screen: PageScreen; id: string | null } {
  const parts = path.split('/').filter(Boolean)
  if (parts.length === 2 && PAGE_SCREENS.has(parts[0] as PageScreen) && parts[1]) {
    return { screen: parts[0] as PageScreen, id: parts[1] }
  }
  return { screen: 'list', id: null }
}
