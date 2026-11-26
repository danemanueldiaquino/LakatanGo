import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import AuthShell, { MobileLogo } from '../../components/auth/AuthShell.jsx'

export default function BuyerDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <AuthShell
      quote="Reliable farm-to-stall crate ordering for local vendors and market retailers."
      name="Aling Rosa"
      role="Fruit stall owner, Carbon Market, Cebu"
    >
      <div className="mx-auto w-full max-w-sm">
        <MobileLogo className="mb-8" />
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Welcome, {user.name}
        </h1>
        <p className="mt-2 text-sm text-mute">{user.email}</p>
        <p className="mt-6 rounded-lg bg-leaf-soft p-4 text-sm text-leaf-deep">
          You are signed in as a LakatanGo buyer.
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
        >
          Sign out
        </button>
      </div>
    </AuthShell>
  )
}
