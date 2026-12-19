import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SidePanel } from '../../ui/SidePanel'
import { renderUi } from '../render'

afterEach(() => {
  cleanup()
})

describe('SidePanel', () => {
  it('renders body content above the bottom actions', () => {
    renderUi(
      <SidePanel actions={<button type="button">Hint</button>}>
        <p>Queen's Gambit</p>
      </SidePanel>,
    )

    const name = screen.getByText("Queen's Gambit")
    const hint = screen.getByRole('button', { name: 'Hint' })
    const panel = name.closest('.side-panel')
    const actions = hint.closest('.panel-actions')

    expect(panel).toContainElement(screen.getByText("Queen's Gambit"))
    expect(panel?.querySelector('.side-panel-body')).toContainElement(name)
    expect(actions).toContainElement(hint)
    expect(name.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
