import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { createBoardStore } from 'src/utils/board/createBoardStore'

function fenAfter(sans: string[]): string {
  const chess = new Chess()
  for (const san of sans) chess.move(san)
  return chess.fen()
}

describe('createBoardStore', () => {
  it('starts at the start position with an empty line', () => {
    const store = createBoardStore({ startSans: ['d4', 'd5'] })
    const state = store.getState()

    expect(state.sans).toEqual([])
    expect(state.fen).toBe(fenAfter(['d4', 'd5']))
    expect(state.lastMove).toEqual(['d7', 'd5'])
    expect(state.canBack).toBe(false)
    expect(state.canForward).toBe(false)
  })

  it('has no last move on the initial board', () => {
    const store = createBoardStore({ startSans: [] })

    expect(store.getState().fen).toBe(new Chess().fen())
    expect(store.getState().lastMove).toBeUndefined()
  })

  it('opens on a given line and ply', () => {
    const store = createBoardStore({ startSans: ['d4'], line: ['d5', 'c4'], ply: 1 })

    expect(store.getState().sans).toEqual(['d5'])
    expect(store.getState().canForward).toBe(true)
  })

  it('plays moves and derives the position', () => {
    const store = createBoardStore({ startSans: [] })

    store.getState().playSan('e4')
    store.getState().playSan('e5')

    expect(store.getState().sans).toEqual(['e4', 'e5'])
    expect(store.getState().fen).toBe(fenAfter(['e4', 'e5']))
    expect(store.getState().lastMove).toEqual(['e7', 'e5'])
    expect(store.getState().canBack).toBe(true)
  })

  it('moves back and forward through the line', () => {
    const store = createBoardStore({ startSans: [], line: ['e4', 'e5', 'Nf3'] })

    store.getState().back()
    store.getState().back()
    expect(store.getState().sans).toEqual(['e4'])
    expect(store.getState().canForward).toBe(true)

    store.getState().forward()
    expect(store.getState().sans).toEqual(['e4', 'e5'])
  })

  it('replaces the rest of the line when playing from an earlier ply', () => {
    const store = createBoardStore({ startSans: [], line: ['e4', 'e5', 'Nf3'] })

    store.getState().back()
    store.getState().back()
    store.getState().playSan('c5')

    expect(store.getState().line).toEqual(['e4', 'c5'])
    expect(store.getState().canForward).toBe(false)
  })

  it('ignores back at ply 0 and forward at the end', () => {
    const store = createBoardStore({ startSans: [], line: ['e4'] })
    const atEnd = store.getState()

    store.getState().forward()
    expect(store.getState()).toBe(atEnd)

    store.getState().back()
    const atStart = store.getState()
    store.getState().back()
    expect(store.getState()).toBe(atStart)
  })

  it('resets to the start position', () => {
    const store = createBoardStore({ startSans: ['d4'], line: ['d5', 'c4'] })

    store.getState().reset()

    expect(store.getState().line).toEqual([])
    expect(store.getState().fen).toBe(fenAfter(['d4']))
  })

  it('shows a line and clamps the ply', () => {
    const store = createBoardStore({ startSans: [] })

    store.getState().showLine(['e4', 'e5'], 5)
    expect(store.getState().sans).toEqual(['e4', 'e5'])

    store.getState().showLine(['d4'], -1)
    expect(store.getState().sans).toEqual([])
  })

  it('keeps two instances independent', () => {
    const first = createBoardStore({ startSans: [] })
    const second = createBoardStore({ startSans: [] })

    first.getState().playSan('e4')

    expect(first.getState().sans).toEqual(['e4'])
    expect(second.getState().sans).toEqual([])
  })
})
