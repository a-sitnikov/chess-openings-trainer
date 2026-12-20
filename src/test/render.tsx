import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Wrapper } from './mantine'

export function renderUi(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return render(ui, { wrapper: Wrapper, ...options })
}
