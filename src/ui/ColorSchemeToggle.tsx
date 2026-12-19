import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'

export function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('dark')
  const next = computed === 'dark' ? 'light' : 'dark'

  function clickHandle() {
    setColorScheme(next)
  }

  return (
    <ActionIcon
      variant="default"
      size="lg"
      aria-label="Toggle color scheme"
      onClick={clickHandle}
    >
      {computed === 'dark' ? '☀' : '☾'}
    </ActionIcon>
  )
}
