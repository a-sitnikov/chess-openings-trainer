import { Anchor, Button, Center, Group, Stack, Text } from '@mantine/core'
import { Link } from 'wouter'
import { pagePath } from 'src/utils/nav/routes'

interface IProps {
  onCreate: () => void
}

export function EmptyList({ onCreate }: IProps) {
  return (
    <Center className="list-empty">
      <Stack align="center" gap="md">
        <Text ta="center">You have no openings in repertoire</Text>
        <Group gap="sm">
          <Button onClick={onCreate}>Create</Button>
          <Text>
            or{' '}
            <Anchor component={Link} href={pagePath('settings')}>
              Import
            </Anchor>
          </Text>
        </Group>
      </Stack>
    </Center>
  )
}
