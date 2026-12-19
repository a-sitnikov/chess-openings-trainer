import { describe, expect, it } from 'vitest'
import { navTitle, pagePath, pageTitle, parsePagePath } from '../../../utils/nav/routes'

describe('page routes', () => {
  it('builds list and repertoire page paths', () => {
    expect(pagePath('list')).toBe('/')
    expect(pagePath('edit', 'rep-1')).toBe('/edit/rep-1')
    expect(pagePath('view', 'rep-1')).toBe('/view/rep-1')
    expect(pagePath('train', 'rep-1')).toBe('/train/rep-1')
  })

  it('parses list and repertoire page paths', () => {
    expect(parsePagePath('/')).toEqual({ screen: 'list', id: null })
    expect(parsePagePath('/create/rep-1')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/edit/rep-1')).toEqual({ screen: 'edit', id: 'rep-1' })
    expect(parsePagePath('/view/rep-1')).toEqual({ screen: 'view', id: 'rep-1' })
    expect(parsePagePath('/train/rep-1')).toEqual({ screen: 'train', id: 'rep-1' })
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

  it('formats the nav heading as app: title', () => {
    expect(navTitle('list')).toBe('Chess Openings Trainer: Repertoires')
    expect(navTitle('edit')).toBe('Chess Openings Trainer: Edit')
    expect(navTitle('view')).toBe('Chess Openings Trainer: View')
    expect(navTitle('train')).toBe('Chess Openings Trainer: Train')
  })
})
