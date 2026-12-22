import preview from '../preview'
import { ViewScreen } from 'src/pages/view/ViewScreen'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'
import { StatefulView } from './StatefulView'
import { VIEW_CARDS } from './viewStoryData'

const meta = preview.meta({
  title: 'Pages/View',
  component: ViewScreen,
  tags: ['autodocs'],
  args: {
    repertoire: QUEENS_GAMBIT,
    cards: VIEW_CARDS,
    onEdit: () => undefined,
    onTrain: () => undefined,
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
  render: () => <StatefulView />,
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
