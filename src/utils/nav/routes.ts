export type PageScreen = 'list' | 'edit' | 'view' | 'train'

const PAGE_SCREENS = new Set<PageScreen>(['edit', 'view', 'train'])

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
