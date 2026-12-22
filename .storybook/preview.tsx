import type { ReactNode } from 'react'
import { definePreview } from '@storybook/react-vite'
import addonDocs from '@storybook/addon-docs'
import { MantineProvider } from '@mantine/core'
import { theme } from 'src/theme'
import '@mantine/core/styles.css'
import 'src/index.css'

function withMantine(
  Story: () => ReactNode,
  context: { title?: string; globals: { theme?: unknown } },
) {
  return (
    <MantineProvider
      theme={theme}
      forceColorScheme={context.globals.theme === 'light' ? 'light' : 'dark'}
    >
      {context.title?.startsWith('Pages/') ? (
        <Story />
      ) : (
        <div style={{ width: 560, display: 'flex', justifyContent: 'center' }}>
          <Story />
        </div>
      )}
    </MantineProvider>
  )
}

const preview = definePreview({
  addons: [addonDocs()],
  parameters: {
    layout: 'centered',
  },
  globalTypes: {
    theme: {
      description: 'Color scheme for components',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'light', icon: 'sun', title: 'Light' },
          { value: 'dark', icon: 'moon', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'dark',
  },
  decorators: [withMantine],
})

export default preview
