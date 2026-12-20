import { describe, expect, it } from 'vitest'
import { hashHref } from 'src/utils/nav/githubHash'

describe('github hash hrefs', () => {
  it('clears the query when a page has no line', () => {
    expect(hashHref('/')).toBe('?#/')
    expect(hashHref('/edit/rep-1')).toBe('?#/edit/rep-1')
    expect(hashHref('/view/rep-1')).toBe('?#/view/rep-1')
    expect(hashHref('/train/rep-1')).toBe('?#/train/rep-1')
  })

  it('keeps an edit line in the query before the hash', () => {
    expect(hashHref('/edit/rep-1?line=e6-Nc3')).toBe('?line=e6-Nc3#/edit/rep-1')
  })
})
