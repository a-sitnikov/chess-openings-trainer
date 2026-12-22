import type { ReactNode } from 'react'
import preview from '../preview'
import { RepertoireCard } from 'src/pages/list/RepertoireCard'
import { QUEENS_GAMBIT, QUEENS_GAMBIT_CARDS } from './repertoireStoryData'

function withListWidth(Story: () => ReactNode) {
  return (
    <div style={{ width: '100%', maxWidth: 960 }}>
      <Story />
    </div>
  )
}

const meta = preview.meta({
  title: 'Pages/RepertoireCard',
  component: RepertoireCard,
  tags: ['autodocs'],
  args: {
    repertoire: QUEENS_GAMBIT,
    cards: QUEENS_GAMBIT_CARDS,
    onOpen: () => undefined,
    onDelete: () => undefined,
  },
  decorators: [withListWidth],
  parameters: {
    layout: 'padded',
    viewport: {
      options: {
        desktop: {
          name: 'Desktop',
          styles: { width: '960px', height: '720px' },
          type: 'desktop',
        },
        mobile2: {
          name: 'Large mobile',
          styles: { width: '414px', height: '896px' },
          type: 'mobile',
        },
      },
    },
  },
})

export const Desktop = meta.story({
  globals: {
    viewport: { value: 'desktop' },
  },
})

export const Mobile = meta.story({
  globals: {
    viewport: { value: 'mobile2' },
  },
})
