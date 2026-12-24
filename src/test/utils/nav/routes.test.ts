import { describe, expect, it } from 'vitest'
import {
  navTitle,
  pagePath,
  pageTitle,
  hasLine,
  parseLine,
  parsePagePath,
  parseViewMode,
} from 'src/utils/nav/routes'

describe('page routes', () => {
  it('builds list and repertoire page paths', () => {
    expect(pagePath('list')).toBe('/')
    expect(pagePath('create')).toBe('/create')
    expect(pagePath('settings')).toBe('/settings')
    expect(pagePath('import')).toBe('/import')
    expect(pagePath('edit', 'rep-1')).toBe('/edit/rep-1')
    expect(pagePath('view', 'rep-1')).toBe('/view/rep-1')
    expect(pagePath('view', 'rep-1', [], 'tree')).toBe('/view/rep-1?view=tree')
    expect(pagePath('train', 'rep-1')).toBe('/train/rep-1')
    expect(pagePath('edit', 'rep-1', ['e6', 'Nc3'])).toBe('/edit/rep-1?line=e6-Nc3')
    expect(pagePath('edit', 'rep-1', ['e4', 'e5', 'O-O'])).toBe('/edit/rep-1?line=e4-e5-OO')
    expect(pagePath('edit', 'rep-1', ['e4', 'e5', 'O-O-O'])).toBe('/edit/rep-1?line=e4-e5-OOO')
    expect(pagePath('train', 'rep-1', ['e6', 'Nc3'])).toBe('/train/rep-1?line=e6-Nc3')
  })

  it('parses list and repertoire page paths', () => {
    expect(parsePagePath('/')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/create')).toEqual({ screen: 'create', id: null })
    expect(parsePagePath('/create/rep-1')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/settings')).toEqual({ screen: 'settings', id: null })
    expect(parsePagePath('/settings/rep-1')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/import')).toEqual({ screen: 'import', id: null })
    expect(parsePagePath('/import/rep-1')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/edit/rep-1')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/view/rep-1')).toEqual({ screen: 'view', id: 'rep-1' })
    expect(parsePagePath('/train/rep-1')).toEqual({ screen: 'train', id: 'rep-1' })
    expect(parsePagePath('/edit/rep-1?line=e6-Nc3')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/train/rep-1?line=e6-Nc3')).toEqual({ screen: 'train', id: 'rep-1' })
  })

  it('reads the tree view mode from the query string', () => {
    expect(parseViewMode('')).toBe('cards')
    expect(parseViewMode('view=tree')).toBe('tree')
    expect(parseViewMode('?view=tree')).toBe('tree')
    expect(parseViewMode('view=cards')).toBe('cards')
  })

  it('reads the line from the query string', () => {
    expect(parseLine('')).toEqual([])
    expect(hasLine('')).toBe(false)
    expect(hasLine('line=')).toBe(true)
    expect(hasLine('?line=')).toBe(true)
    expect(parseLine('line=e6-Nc3')).toEqual(['e6', 'Nc3'])
    expect(parseLine('?line=OO')).toEqual(['O-O'])
    expect(parseLine('line=e4-e5-OO')).toEqual(['e4', 'e5', 'O-O'])
    expect(parseLine('line=e4-e5-OOO')).toEqual(['e4', 'e5', 'O-O-O'])
    expect(parseLine('line=OO%2B')).toEqual(['O-O+'])
    expect(parseLine('line=e4%2B')).toEqual(['e4+'])
  })

  it('accepts line moves in any letter case', () => {
    expect(parseLine('line=Nb2')).toEqual(['Nb2'])
    expect(parseLine('line=nB2')).toEqual(['Nb2'])
    expect(parseLine('line=nb2')).toEqual(['Nb2'])
    expect(parseLine('line=E6-nC3')).toEqual(['e6', 'Nc3'])
    expect(parseLine('line=oo')).toEqual(['O-O'])
    expect(parseLine('line=Oo')).toEqual(['O-O'])
    expect(parseLine('line=ooo')).toEqual(['O-O-O'])
    expect(parseLine('line=bxc4')).toEqual(['bxc4'])
    expect(parseLine('line=Bxc4')).toEqual(['Bxc4'])
    expect(parseLine('line=BXC4')).toEqual(['Bxc4'])
    expect(parseLine('line=E8=q')).toEqual(['e8=Q'])
  })

  it('falls back to the list for unknown paths', () => {
    expect(parsePagePath('/missing')).toEqual({ screen: 'list', id: null })
  })

  it('formats each page title as title - app name', () => {
    expect(pageTitle('list')).toBe('Chess Openings Trainer')
    expect(pageTitle('create')).toBe('Create - Chess Openings Trainer')
    expect(pageTitle('edit')).toBe('Edit - Chess Openings Trainer')
    expect(pageTitle('view')).toBe('View - Chess Openings Trainer')
    expect(pageTitle('train')).toBe('Train - Chess Openings Trainer')
    expect(pageTitle('settings')).toBe('Settings - Chess Openings Trainer')
    expect(pageTitle('import')).toBe('Import - Chess Openings Trainer')
  })

  it('uses the app name as the nav heading', () => {
    expect(navTitle()).toBe('Chess Openings Trainer')
  })
})
