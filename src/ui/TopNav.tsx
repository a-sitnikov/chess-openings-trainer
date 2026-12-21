import { ActionIcon, Burger, Button, Group, Title } from '@mantine/core'
import { Link } from 'wouter'
import { navTitle, pagePath, type PageScreen } from '../utils/nav/routes'
import { ColorSchemeToggle } from './ColorSchemeToggle'

const LINKS: Array<{ screen: PageScreen; label: string }> = [
  { screen: 'list', label: 'Repertoires' },
  { screen: 'create', label: 'Create' },
]

interface IProps {
  screen: PageScreen
  navOpened?: boolean
  onToggleNav?: () => void
  onNavigate?: () => void
}

export function TopNav({
  screen,
  navOpened = false,
  onToggleNav = () => {},
  onNavigate,
}: IProps) {
  return (
    <Group h="100%" justify="space-between" wrap="nowrap">
      <Group gap="sm" wrap="nowrap">
        <Burger opened={navOpened} onClick={onToggleNav} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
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
      <Group gap="sm" wrap="nowrap" visibleFrom="sm">
        <NavLinks screen={screen} />
        <ActionIcon
          component={Link}
          href={pagePath('settings')}
          variant="default"
          size="lg"
          aria-label="Open settings"
          onClick={onNavigate}
        >
          ⚙
        </ActionIcon>
        <ColorSchemeToggle />
      </Group>
      <Group wrap="nowrap" hiddenFrom="sm" style={{ flexShrink: 0 }}>
        <ActionIcon
          component={Link}
          href={pagePath('settings')}
          variant="default"
          size="lg"
          aria-label="Open settings"
          onClick={onNavigate}
        >
          ⚙
        </ActionIcon>
        <ColorSchemeToggle />
      </Group>
    </Group>
  )
}

interface INavLinksProps {
  screen: PageScreen
  onNavigate?: () => void
}

export function NavLinks({
  screen,
  onNavigate,
}: INavLinksProps) {
  return (
    <Group gap="xs" component="nav" aria-label="Main">
      {LINKS.map((link) => {
        const active = screen === link.screen

        return (
          <Button
            key={link.screen}
            component={Link}
            href={pagePath(link.screen)}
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
