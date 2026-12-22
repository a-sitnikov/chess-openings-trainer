import { ActionIcon, Group, Title } from '@mantine/core'
import { Link } from 'wouter'
import { navTitle, pagePath } from '../utils/nav/routes'
import { ColorSchemeToggle } from './ColorSchemeToggle'

export function TopNav() {
  return (
    <Group h="100%" justify="space-between" wrap="nowrap" className="nav-bar">
      <Group gap="sm" wrap="nowrap" className="nav-brand">
        <Title order={1} size="h3" className="nav-title">
          <Link className="nav-logo" href="/" aria-label={navTitle()}>
            <img
              className="nav-logo-mark"
              src={`${import.meta.env.BASE_URL}logo.svg`}
              alt=""
              width={32}
              height={32}
            />
            <span className="nav-logo-label">{navTitle()}</span>
          </Link>
        </Title>
      </Group>
      <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
        <ActionIcon
          component={Link}
          href={pagePath('settings')}
          variant="default"
          size="lg"
          aria-label="Open settings"
        >
          ⚙
        </ActionIcon>
        <ColorSchemeToggle />
      </Group>
    </Group>
  )
}
