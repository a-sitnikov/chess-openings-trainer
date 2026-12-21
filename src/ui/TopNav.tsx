import { Burger, Button, Group, Title } from '@mantine/core'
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
}

export function TopNav({
  screen,
  navOpened = false,
  onToggleNav = () => {},
}: IProps) {
  return (
    <Group h="100%" justify="space-between" wrap="nowrap">
      <Group gap="sm" wrap="nowrap">
        <Burger opened={navOpened} onClick={onToggleNav} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
        <Title order={1} size="h3">
          <Link className="nav-logo" href="/">
            <img
              className="nav-logo-mark"
              src={`${import.meta.env.BASE_URL}logo.svg`}
              alt=""
              width={32}
              height={32}
            />
            {navTitle()}
          </Link>
        </Title>
      </Group>
      <Group gap="sm" wrap="nowrap" visibleFrom="sm">
        <NavLinks screen={screen} />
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
