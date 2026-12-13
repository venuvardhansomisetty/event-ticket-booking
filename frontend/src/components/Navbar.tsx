import { User } from '../types';

export type AppPage = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
}

export function Navbar({ user, activePage, onNavigate, onLogout }: NavbarProps) {
  const navLinkClass = (page: AppPage) =>
    `px-3 py-1.5 text-sm font-medium transition-colors border-b-2 ${
      activePage === page
        ? 'border-forest text-forest'
        : 'border-transparent text-muted hover:text-ink'
    }`;

  return (
    <header className="bg-card border-b border-rule">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="font-serif text-2xl font-semibold tracking-tight text-ink text-left"
          >
            BoxOffice
          </button>

          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('events')}
              aria-current={activePage === 'events' ? 'page' : undefined}
              className={navLinkClass('events')}
            >
              Events
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              aria-current={activePage === 'bookings' ? 'page' : undefined}
              className={navLinkClass('bookings')}
            >
              My Bookings
            </button>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-current={activePage === 'admin' ? 'page' : undefined}
                className={navLinkClass('admin')}
              >
                Admin
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-muted">
            {user.name}
            {user.role === 'admin' && (
              <span className="ml-2 px-2 py-0.5 text-xs uppercase tracking-wider bg-forest-soft text-forest border border-rule">
                Admin
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 border border-rule text-ink hover:bg-paper transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
