import { Paper, Stack, Text } from '@mantine/core'

interface IProps {
  san: string
}

export function EditErrorScreen({ san }: IProps) {
  return (
    <Paper p="md" withBorder>
      <Stack gap="sm">
        <Text fw={700}>Illegal move in line</Text>
        <Text c="dimmed">{san}</Text>
      </Stack>
    </Paper>
  )
}
