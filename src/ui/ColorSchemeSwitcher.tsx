import { SegmentedControl, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'

export function ColorSchemeSwitcher() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('dark')

  function colorSchemeHandle(value: string) {
    if (value === 'light' || value === 'dark') setColorScheme(value)
  }

  return (
    <SegmentedControl
      aria-label="Color scheme"
      value={computed}
      onChange={colorSchemeHandle}
      data={[
        { label: 'Light', value: 'light' },
        { label: 'Dark', value: 'dark' },
      ]}
    />
  )
}
