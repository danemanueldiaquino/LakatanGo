import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import PageTransition from '../PageTransition.jsx'
import AdminIcon from './AdminIcon.jsx'
import {
  fetchAdminProducts,
  fetchAvailableCrateCount,
  fetchProductGrades,
} from '../../lib/admin.js'

const navigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/products', label: 'Manage Products', icon: 'box' },
  { to: '/admin/orders', label: 'Manage Orders', icon: 'list' },
  { to: '/admin/deliveries', label: 'Manage Deliveries', icon: 'truck' },
]

function Brand() {
  return (
    <Link to="/admin/dashboard" className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold text-leaf-deep">
        <AdminIcon name="leaf" />
      </span>
      <span className="font-display text-xl font-bold tracking-tight">
        Lakatan<span className="text-leaf">Go</span>
      </span>
    </Link>
  )
}

function Navigation({ onNavigate }) {
  return (
    <nav aria-label="Admin navigation" className="mt-6 space-y-1">
      {navigation.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-gold-soft text-ink'
                : 'text-mute hover:bg-surface hover:text-ink'
            }`
          }
        >
          <AdminIcon name={icon} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function formatToday() {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date())
}

export default function AdminLayout() {
  const { token, user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [grades, setGrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  useEffect(() => {
    if (!pathname.startsWith('/admin/products')) {
      return undefined
    }

    let active = true

    async function loadDashboardData() {
      setLoading(true)
      setError('')

      try {
        const [productList, gradeList] = await Promise.all([
          fetchAdminProducts(token),
          fetchProductGrades(token),
        ])
        const productsWithStock = await Promise.all(
          productList.map(async (product) => ({
            ...product,
            availableCrateCount: await fetchAvailableCrateCount(token, product.id),
          })),
        )

        if (active) {
          setProducts(productsWithStock)
          setGrades(gradeList)
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to load admin data.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboardData()
    return () => {
      active = false
    }
  }, [pathname, retryCount, token])

  const outletContext = useMemo(
    () => ({
      products,
      setProducts,
      grades,
      loading,
      error,
      retry: () => setRetryCount((count) => count + 1),
    }),
    [products, grades, loading, error],
  )

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <div className="flex min-h-screen">
        {mobileNavOpen && (
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
          />
        )}
        <aside
          id="admin-sidebar"
          className={`fixed bottom-0 left-0 top-0 z-50 flex h-screen w-64 shrink-0 flex-col justify-between border-r border-line bg-white p-5 transition-transform lg:sticky lg:bottom-auto lg:top-0 lg:z-auto lg:visible lg:translate-x-0 ${
            mobileNavOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          <div>
            <Brand />
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-leaf-soft px-2.5 py-0.5 text-xs font-semibold text-leaf-deep">
              <AdminIcon name="shield" className="h-3.5 w-3.5" /> Admin
            </span>
            <Navigation onNavigate={() => setMobileNavOpen(false)} />
          </div>
          <div className="space-y-3">
            <Link
              to="/admin/profile"
              aria-label="Edit admin profile"
              className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-leaf/40 hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-leaf font-semibold text-white">
                {(user?.name?.trim() || user?.email || 'Admin')
                  .split(/[\s@._-]+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0].toUpperCase())
                  .join('')}
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <p className="max-w-full truncate text-sm font-semibold leading-tight">
                  {user?.name?.trim()?.split(/\s+/)[0] || 'Administrator'}
                </p>
                <p className="max-w-full truncate text-xs text-mute">{user?.email || ''}</p>
                <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
                  <AdminIcon name="shield" className="h-3.5 w-3.5" />
                  Farm administrator
                </span>
              </div>
              <AdminIcon name="chevronRight" className="h-4 w-4 shrink-0 text-mute" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-mute transition-colors hover:bg-surface hover:text-ink"
            >
              <AdminIcon name="logout" className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-line bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open admin navigation"
                aria-expanded={mobileNavOpen}
                aria-controls="admin-sidebar"
                className="rounded-lg p-2 text-mute hover:bg-surface hover:text-ink lg:hidden"
              >
                <AdminIcon name="menu" />
              </button>
              <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                {pathname.startsWith('/admin/profile')
                  ? 'Admin profile'
                  : navigation.find(({ to }) => pathname.startsWith(to))?.label || 'Dashboard'}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-mute sm:inline">{formatToday()}</span>
              <button type="button" onClick={handleLogout} className="text-sm font-semibold text-leaf hover:underline lg:hidden">
                Sign out
              </button>
            </div>
          </header>
          <main className="mx-auto max-w-[1200px] p-4 sm:p-6">
            <PageTransition transitionKey={pathname} outletContext={outletContext} />
          </main>
        </div>
      </div>
    </div>
  )
}
