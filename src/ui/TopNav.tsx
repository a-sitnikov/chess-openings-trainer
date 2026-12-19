import { Burger, Button, Group, Title } from '@mantine/core'
import { Link } from 'wouter'
import { navTitle, pagePath, type PageScreen } from '../utils/nav/routes'
import { ColorSchemeToggle } from './ColorSchemeToggle'

const LINKS: Array<{ screen: PageScreen; label: string }> = [
  { screen: 'list', label: 'Repertoires' },
  { screen: 'edit', label: 'Edit' },
  { screen: 'view', label: 'View' },
  { screen: 'train', label: 'Train' },
]

function toggleNavHandle() {}

interface IProps {
  screen: PageScreen
  repertoireId: string | null
  navOpened?: boolean
  onToggleNav?: () => void
}

export function TopNav({
  screen,
  repertoireId,
  navOpened = false,
  onToggleNav = toggleNavHandle,
}: IProps) {
  return (
    <Group h="100%" justify="space-between" wrap="nowrap">
      <Group gap="sm" wrap="nowrap">
        <Burger opened={navOpened} onClick={onToggleNav} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
        <Title order={1} size="h3">
          {navTitle(screen)}
        </Title>
      </Group>
      <Group gap="sm" wrap="nowrap" visibleFrom="sm">
        <NavLinks screen={screen} repertoireId={repertoireId} />
        <ColorSchemeToggle />
      </Group>
      <Group hiddenFrom="sm">
        <ColorSchemeToggle />
      </Group>
    </Group>
  )
}

interface INavLinksProps {
  screen: PageScreen
  repertoireId: string | null
  onNavigate?: () => void
}

export function NavLinks({
  screen,
  repertoireId,
  onNavigate,
}: INavLinksProps) {
  return (
    <Group gap="xs" component="nav" aria-label="Main">
      {LINKS.map((link) => {
        const active = screen === link.screen
        if (link.screen !== 'list' && !repertoireId) {
          return (
            <Button key={link.screen} disabled>
              {link.label}
            </Button>
          )
        }

        return (
          <Button
            key={link.screen}
            component={Link}
            href={pagePath(link.screen, repertoireId ?? undefined)}
            variant={active ? 'filled' : 'default'}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
          >
            {link.label}
          </Button>
        )
      })}
    </Group>
  )
}
