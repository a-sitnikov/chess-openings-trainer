import type { ReactNode } from 'react'
import preview from '../preview'
import { SansLine } from 'src/ui/SansLine'

function withNarrowWidth(Story: () => ReactNode) {
  return (
    <div style={{ width: 160 }}>
      <Story />
    </div>
  )
}

function withWrapWidth(Story: () => ReactNode) {
  return (
    <div style={{ width: 280 }}>
      <Story />
    </div>
  )
}

const SHORT_LINE = ['d4', 'd5', 'c4']
const FIGURINE_LINE = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O']
const LONG_LINE = [
  'e4',
  'e5',
  'Nf3',
  'Nc6',
  'Bb5',
  'a6',
  'Ba4',
  'Nf6',
  'O-O',
  'Be7',
  'Re1',
  'b5',
  'Bb3',
  'd6',
]
const EDITOR_LINE = ['d4', 'd5', 'c4', 'e6', 'Nc3']

const meta = preview.meta({
  title: 'UI/SansLine',
  component: SansLine,
  tags: ['autodocs'],
  args: {
    sans: SHORT_LINE,
  },
})

export const Default = meta.story({})

export const Figurines = meta.story({
  args: {
    sans: FIGURINE_LINE,
  },
})

export const Promotion = meta.story({
  args: {
    sans: ['e8=Q'],
  },
})

export const Small = meta.story({
  args: {
    className: 'sans-line-sm',
    sans: FIGURINE_LINE,
  },
})

export const Multiline = meta.story({
  args: {
    multiline: true,
    sans: LONG_LINE,
  },
  decorators: [withWrapWidth],
})

export const Overflow = meta.story({
  args: {
    sans: LONG_LINE,
  },
  decorators: [withNarrowWidth],
})

export const StartMoves = meta.story({
  args: {
    sans: EDITOR_LINE,
    startCount: 3,
  },
})

export const UnplayedTail = meta.story({
  args: {
    multiline: true,
    sans: EDITOR_LINE,
    startCount: 3,
    playedCount: 4,
  },
  decorators: [withWrapWidth],
})
