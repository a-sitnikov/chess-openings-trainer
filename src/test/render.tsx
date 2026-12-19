import { MantineProvider } from '@mantine/core'
import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { theme } from '../theme'

interface IProps {
  children: ReactNode
}

function Wrapper({ children }: IProps) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="dark" env="test">
      {children}
    </MantineProvider>
  )
}

export function renderUi(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return render(ui, { wrapper: Wrapper, ...options })
}
