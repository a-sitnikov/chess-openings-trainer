import { Link } from 'wouter'
import { pagePath, type PageScreen } from '../nav/routes'

const LINKS: Array<{ screen: PageScreen; label: string }> = [
  { screen: 'list', label: 'Repertoires' },
  { screen: 'create', label: 'Create' },
  { screen: 'edit', label: 'Edit' },
  { screen: 'view', label: 'View' },
  { screen: 'train', label: 'Train' },
]

export function TopNav({
  screen,
  repertoireId,
}: {
  screen: PageScreen
  repertoireId: string | null
}) {
  return (
    <header className="topbar">
      <h1>Openings Trainer</h1>
      <nav className="topnav" aria-label="Main">
        {LINKS.map((link) => {
          const active = screen === link.screen
          if (link.screen !== 'list' && !repertoireId) {
            return (
              <button key={link.screen} type="button" disabled>
                {link.label}
              </button>
            )
          }

          return (
            <Link
              key={link.screen}
              href={pagePath(link.screen, repertoireId ?? undefined)}
              className={active ? 'active' : ''}
              aria-current={active ? 'page' : undefined}
            >
              {link.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
