import { Button, Group, Stack, Title } from '@mantine/core'

export function SettingsScreen() {
  return (
    <Stack gap="sm">
      <Title order={2}>Settings</Title>
      <Group>
        <Button>Export</Button>
        <Button>Import</Button>
      </Group>
    </Stack>
  )
}
