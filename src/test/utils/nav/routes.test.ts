import { describe, expect, it } from 'vitest'
import { navTitle, pagePath, pageTitle, parseEditLine, parsePagePath } from '../../../utils/nav/routes'

describe('page routes', () => {
  it('builds list and repertoire page paths', () => {
    expect(pagePath('list')).toBe('/')
    expect(pagePath('edit', 'rep-1')).toBe('/edit/rep-1')
    expect(pagePath('view', 'rep-1')).toBe('/view/rep-1')
    expect(pagePath('train', 'rep-1')).toBe('/train/rep-1')
    expect(pagePath('edit', 'rep-1', ['e6', 'Nc3'])).toBe('/edit/rep-1?line=e6-Nc3')
    expect(pagePath('edit', 'rep-1', ['e4', 'e5', 'O-O'])).toBe('/edit/rep-1?line=e4-e5-OO')
    expect(pagePath('edit', 'rep-1', ['e4', 'e5', 'O-O-O'])).toBe('/edit/rep-1?line=e4-e5-OOO')
  })

  it('parses list and repertoire page paths', () => {
    expect(parsePagePath('/')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/create/rep-1')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/edit/rep-1')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/view/rep-1')).toEqual({ screen: 'view', id: 'rep-1' })
    expect(parsePagePath('/train/rep-1')).toEqual({ screen: 'train', id: 'rep-1' })
    expect(parsePagePath('/edit/rep-1?line=e6-Nc3')).toEqual({ screen: 'edit', id: 'rep-1' })
  })

  it('reads the edit line from the query string', () => {
    expect(parseEditLine('')).toEqual([])
    expect(parseEditLine('line=e6-Nc3')).toEqual(['e6', 'Nc3'])
    expect(parseEditLine('?line=OO')).toEqual(['O-O'])
    expect(parseEditLine('line=e4-e5-OO')).toEqual(['e4', 'e5', 'O-O'])
    expect(parseEditLine('line=e4-e5-OOO')).toEqual(['e4', 'e5', 'O-O-O'])
    expect(parseEditLine('line=OO%2B')).toEqual(['O-O+'])
    expect(parseEditLine('line=e4%2B')).toEqual(['e4+'])
  })

  it('falls back to the list for unknown paths', () => {
    expect(parsePagePath('/missing')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/create')).toEqual({ screen: 'list', id: null })
  })

  it('formats each page title as title - app name', () => {
    expect(pageTitle('list')).toBe('Repertoires - Chess Openings Trainer')
    expect(pageTitle('edit')).toBe('Edit - Chess Openings Trainer')
    expect(pageTitle('view')).toBe('View - Chess Openings Trainer')
    expect(pageTitle('train')).toBe('Train - Chess Openings Trainer')
  })

  it('uses the app name as the nav heading', () => {
    expect(navTitle()).toBe('Chess Openings Trainer')
  })
})
