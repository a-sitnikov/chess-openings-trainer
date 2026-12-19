import { describe, expect, it } from 'vitest'
import { isAbortError } from '../../utils/error'

describe('isAbortError', () => {
  it('accepts an Error named AbortError', () => {
    const error = new Error('The operation was aborted.')
    error.name = 'AbortError'
    expect(isAbortError(error)).toBe(true)
  })

  it('rejects other errors and non-errors', () => {
    expect(isAbortError(new Error('Explorer request failed: 500'))).toBe(false)
    expect(isAbortError({ name: 'AbortError' })).toBe(false)
    expect(isAbortError(null)).toBe(false)
  })
})
