import type { ReactNode } from 'react'
import preview from '../preview'
import { EditableText } from 'src/ui/EditableText'
import { StatefulEditableText } from './StatefulEditableText'

function withFullWidth(Story: () => ReactNode) {
  return (
    <div style={{ width: '100%' }}>
      <Story />
    </div>
  )
}

const meta = preview.meta({
  title: 'UI/EditableText',
  component: EditableText,
  tags: ['autodocs'],
  args: {
    name: "Queen's Gambit",
    label: 'Name',
    requiredError: 'Name is required',
    onSave: () => undefined,
  },
  decorators: [withFullWidth],
  render: (args) => (
    <StatefulEditableText
      key={args.name}
      name={args.name}
      label={args.label}
      requiredError={args.requiredError}
    />
  ),
})

export const Default = meta.story({})

export const LongName = meta.story({
  args: {
    name: "Queen's Gambit Declined: Orthodox Defense, Classical Variation",
  },
})
