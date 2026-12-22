import preview from '../preview'
import { ListScreen } from 'src/pages/list/ListScreen'
import { StatefulList } from './StatefulList'
import {
  QUEENS_GAMBIT,
  QUEENS_GAMBIT_CARDS,
  SICILIAN,
  SICILIAN_CARDS,
} from './repertoireStoryData'

const meta = preview.meta({
  title: 'Pages/List',
  component: ListScreen,
  tags: ['autodocs'],
  args: {
    repertoires: [QUEENS_GAMBIT, SICILIAN],
    cardsByRep: {
      [QUEENS_GAMBIT.id]: QUEENS_GAMBIT_CARDS,
      [SICILIAN.id]: SICILIAN_CARDS,
    },
    onOpen: () => undefined,
    onDelete: () => undefined,
  },
  parameters: {
    layout: 'fullscreen',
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
  render: () => <StatefulList />,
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
