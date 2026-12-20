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

export function navTitle(): string {
  return APP_NAME
}

export function pagePath(screen: PageScreen, id?: string, sans: string[] = []): string {
  if (screen === 'list' || !id) return '/'
  const path = `/${screen}/${id}`
  if (screen !== 'edit' || sans.length === 0) return path
  return `${path}?line=${encodeURIComponent(sans.map(encodeLineSan).join('-'))}`
}

function encodeLineSan(san: string): string {
  if (san.startsWith('O-O-O')) return `OOO${san.slice(5)}`
  if (san.startsWith('O-O')) return `OO${san.slice(3)}`
  return san
}

function decodeLineSan(token: string): string {
  if (token.startsWith('OOO')) return `O-O-O${token.slice(3)}`
  if (token.startsWith('OO')) return `O-O${token.slice(2)}`
  return token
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
  return line.split('-').filter(Boolean).map(decodeLineSan)
}
