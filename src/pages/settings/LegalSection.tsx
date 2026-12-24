import { Anchor, Group, Stack, Title } from '@mantine/core'

export function LegalSection() {
  return (
    <Stack gap="sm">
      <Title order={2} size="h4">Legal</Title>
      <Group>
        <Anchor href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy Policy</Anchor>
        <Anchor href={`${import.meta.env.BASE_URL}terms.html`}>Terms of Service</Anchor>
      </Group>
    </Stack>
  )
}
