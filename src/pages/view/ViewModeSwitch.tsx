import { SegmentedControl } from '@mantine/core'

export type ViewMode = 'cards' | 'tree'

interface IProps {
  value: ViewMode
  onChange: (mode: ViewMode) => void
}

export function ViewModeSwitch({ value, onChange }: IProps) {
  function modeHandle(next: string) {
    if (next === 'cards' || next === 'tree') onChange(next)
  }

  return (
    <SegmentedControl
      aria-label="View mode"
      value={value}
      onChange={modeHandle}
      data={[
        { label: 'Cards', value: 'cards' },
        { label: 'Tree', value: 'tree' },
      ]}
    />
  )
}
