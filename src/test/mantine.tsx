import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import type { ReactNode } from 'react'
import { theme } from '../theme'

interface IProps {
  children: ReactNode
}

export function Wrapper({ children }: IProps) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="dark" env="test">
      <Notifications />
      {children}
    </MantineProvider>
  )
}
