import preview from '../preview'
import { TrainScreen } from 'src/pages/train/TrainScreen'
import { QUEENS_GAMBIT } from '../list/repertoireStoryData'
import { StatefulTrain } from './StatefulTrain'
import { TRAIN_CARDS, TRAIN_STATS } from './trainStoryData'

const meta = preview.meta({
  title: 'Pages/Train',
  component: TrainScreen,
  tags: ['autodocs'],
  args: {
    repertoire: QUEENS_GAMBIT,
    cards: TRAIN_CARDS,
    stats: TRAIN_STATS,
    onSave: () => undefined,
    onEdit: () => undefined,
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
  render: () => <StatefulTrain />,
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
