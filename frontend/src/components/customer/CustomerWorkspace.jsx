import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CustomerNotificationCenter from './CustomerNotificationCenter.jsx'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'place-order', label: 'Place Order', icon: 'box' },
  { id: 'orders', label: 'My Orders', icon: 'list' },
]

function Icon({ name, className = 'h-5 w-5' }) {
  const paths = {
    dashboard: (
      <>
        <rect width="7" height="9" x="3" y="3" rx="1" />
        <rect width="7" height="5" x="14" y="3" rx="1" />
        <rect width="7" height="9" x="14" y="12" rx="1" />
        <rect width="7" height="5" x="3" y="16" rx="1" />
      </>
    ),
    box: (
      <>
        <path d="m7.5 4.27 9 5.15" />
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
      </>
    ),
    list: (
      <>
        <rect width="8" height="4" x="8" y="2" rx="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" />
      </>
    ),
    leaf: (
      <>
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </>
    ),
    shield: (
      <>
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    trend: (
      <>
        <path d="M16 7h6v6M22 7l-8.5 8.5-5-5L2 17" />
      </>
    ),
    truck: (
      <>
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
        <circle cx="17" cy="18" r="2" />
        <circle cx="7" cy="18" r="2" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    creditCard: (
      <>
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <path d="M2 10h20" />
      </>
    ),
    calendar: (
      <>
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
    close: <path d="m18 6-12 12M6 6l12 12" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
      </>
    ),
  }

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold text-leaf-deep">
        <Icon name="leaf" />
      </div>
      <span className="font-display text-xl font-bold tracking-tight text-ink">
        Lakatan<span className="text-leaf">Go</span>
      </span>
    </div>
  )
}

function CustomerIdentity({ user, onNavigate }) {
  const fullName = typeof user?.name === 'string' ? user.name.trim() : ''
  const firstName = fullName ? fullName.split(/\s+/)[0] : 'Customer'
  const email = user?.email || ''
  const initials = (fullName || email || 'Customer')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  return (
    <Link
      to="/buyer/profile"
      aria-label="Edit customer profile"
      onClick={onNavigate}
      className="flex min-w-0 max-w-full items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-leaf/40 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-leaf font-semibold text-white">
        {initials}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <p className="max-w-full truncate text-sm font-semibold leading-tight">{firstName}</p>
        <p
          title={email}
          className="min-w-0 max-w-full truncate whitespace-nowrap text-xs text-mute"
        >
          {email}
        </p>
        <span className="mt-1 inline-flex min-w-0 max-w-full items-center gap-1.5 text-xs font-semibold text-leaf">
          <Icon name="shield" className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 truncate">Customer account</span>
        </span>
      </div>
      <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-mute" />
    </Link>
  )
}

function SidebarContent({ section, user, onNavigate, onProfileNavigate, onLogout }) {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col justify-between p-5">
      <div>
        <Logo />
        <nav aria-label="Customer workspace" className="mt-8 min-w-0 max-w-full space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={section === item.id ? 'page' : undefined}
              className={`flex w-full min-w-0 max-w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2 ${
                section === item.id
                  ? 'bg-gold-soft text-ink'
                  : 'text-mute hover:bg-surface hover:text-ink'
              }`}
            >
              <span className={section === item.id ? 'text-turn' : ''}>
                <Icon name={item.icon} />
              </span>
              <span className="min-w-0">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="space-y-3">
        <CustomerIdentity user={user} onNavigate={onProfileNavigate} />
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-mute transition-colors hover:bg-surface hover:text-ink"
        >
          <Icon name="logout" className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  )
}

export default function CustomerWorkspace({
  section,
  user,
  token,
  onNavigate,
  onOrderNavigate,
  onLogout,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()
  const title = NAV_ITEMS.find((item) => item.id === section)?.label
    ?? (section === 'profile' ? 'Customer profile' : 'Dashboard')

  function navigateToSection(nextSection) {
    onNavigate(nextSection)
    setMobileMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-white lg:flex">
        <SidebarContent
          section={section}
          user={user}
          onNavigate={navigateToSection}
          onProfileNavigate={() => setMobileMenuOpen(false)}
          onLogout={onLogout}
        />
      </aside>
      <div className="min-h-screen min-w-0 lg:fixed lg:bottom-0 lg:left-64 lg:right-0 lg:top-0 lg:overflow-y-auto">
        <header className="sticky top-0 z-40 flex min-h-20 items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line lg:hidden"
            >
              <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
            </button>
            <h1 className="truncate font-display text-xl font-bold tracking-tight sm:text-2xl">
              {title}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-lg bg-leaf-soft px-3 py-2 text-sm font-semibold text-leaf-deep md:flex">
              <Icon name="trend" className="h-4 w-4" />
              Product prices per kg
            </div>
            <CustomerNotificationCenter
              Icon={Icon}
              token={token}
              section={section}
              pathname={location.pathname}
              onOrderNavigate={onOrderNavigate}
            />
            <button
              type="button"
              onClick={() => navigateToSection('place-order')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf sm:px-4"
            >
              <Icon name="plus" className="h-4 w-4" />
              <span className="hidden sm:inline">New Bulk Order</span>
              <span className="sm:hidden">New order</span>
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1250px] p-4 sm:p-6">{children}</main>
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
          role="presentation"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            aria-label="Mobile customer navigation"
            className="h-full w-[min(20rem,85vw)] bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <SidebarContent
              section={section}
              user={user}
              onNavigate={navigateToSection}
              onProfileNavigate={() => setMobileMenuOpen(false)}
              onLogout={onLogout}
            />
          </aside>
        </div>
      )}
    </div>
  )
}

export { Icon }
