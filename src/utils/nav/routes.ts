import { normalizeSanCase } from '../chess/position'

export type PageScreen = 'list' | 'create' | 'edit' | 'view' | 'train' | 'settings' | 'import'

export const APP_NAME = 'Chess Openings Trainer'

const PAGE_SCREENS = new Set<PageScreen>(['edit', 'view', 'train'])

const PAGE_TITLES: Record<Exclude<PageScreen, 'list'>, string> = {
  create: 'Create',
  edit: 'Edit',
  view: 'View',
  train: 'Train',
  settings: 'Settings',
  import: 'Import',
}

export function pageTitle(screen: PageScreen): string {
  if (screen === 'list') return APP_NAME
  return `${PAGE_TITLES[screen]} - ${APP_NAME}`
}

export function navTitle(): string {
  return APP_NAME
}

export function pagePath(
  screen: PageScreen,
  id?: string,
  sans: string[] = [],
  viewMode: 'cards' | 'tree' = 'cards',
): string {
  if (screen === 'list') return '/'
  if (screen === 'create') return '/create'
  if (screen === 'settings') return '/settings'
  if (screen === 'import') return '/import'
  if (!id) return '/'
  const path = `/${screen}/${id}`
  if (screen === 'view') return viewMode === 'tree' ? `${path}?view=tree` : path
  if ((screen !== 'edit' && screen !== 'train') || sans.length === 0) return path
  return `${path}?line=${encodeURIComponent(sans.map(encodeLineSan).join('-'))}`
}

function encodeLineSan(san: string): string {
  if (san.startsWith('O-O-O')) return `OOO${san.slice(5)}`
  if (san.startsWith('O-O')) return `OO${san.slice(3)}`
  return san
}

export function parsePagePath(path: string): { screen: PageScreen; id: string | null } {
  const parts = path.split('?')[0]?.split('/').filter(Boolean) ?? []
  if (parts.length === 1 && parts[0] === 'create') {
    return { screen: 'create', id: null }
  }
  if (parts.length === 1 && parts[0] === 'settings') {
    return { screen: 'settings', id: null }
  }
  if (parts.length === 1 && parts[0] === 'import') {
    return { screen: 'import', id: null }
  }
  if (parts.length === 2 && parts[1] && PAGE_SCREENS.has(parts[0] as PageScreen)) {
    return { screen: parts[0] as PageScreen, id: parts[1] }
  }
  return { screen: 'list', id: null }
}

export function parseLine(search: string): string[] {
  const line = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('line')
  if (!line) return []
  return line.split('-').filter(Boolean).map(normalizeSanCase)
}

export function hasLine(search: string): boolean {
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).has('line')
}

export function parseViewMode(search: string): 'cards' | 'tree' {
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('view') ===
    'tree'
    ? 'tree'
    : 'cards'
}
