import { MantineProvider } from '@mantine/core'
import type { ReactNode } from 'react'
import { theme } from '../theme'

interface IProps {
  children: ReactNode
}

export function Wrapper({ children }: IProps) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="dark" env="test">
      {children}
    </MantineProvider>
  )
}
