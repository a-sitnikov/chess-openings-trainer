import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'

export function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('dark')

  return (
    <ActionIcon
      variant="default"
      size="lg"
      aria-label="Toggle color scheme"
      onClick={() => setColorScheme(computed === 'dark' ? 'light' : 'dark')}
    >
      {computed === 'dark' ? '☀' : '☾'}
    </ActionIcon>
  )
}
