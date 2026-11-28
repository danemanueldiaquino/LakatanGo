import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthShell, {
  MobileLogo,
  ShieldIcon,
} from '../../components/auth/AuthShell.jsx'
import { apiFetch } from '../../lib/api.js'

export default function BuyerLogin() {
  const [admin, setAdmin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const formData = new FormData(event.currentTarget)

    try {
      const response = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      })

      const data = await response.json().catch(() => null)

      if (response.status === 401) {
        throw new Error('Invalid email or password.')
      }
      if (response.status >= 500) {
        throw new Error('The server could not sign you in. Please try again later.')
      }
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to sign in. Please check your details.')
      }
      if (!data?.accessToken || !data?.user) {
        throw new Error('The server returned an invalid login response.')
      }

      if (admin) {
        if (data.user.role !== 'ADMIN') {
          setError('This account does not have administrator access.')
          return
        }

        login(data.accessToken, data.user)
        navigate('/admin/dashboard', { replace: true })
        return
      }

      if (data.user.role !== 'CUSTOMER') {
        throw new Error('This account is not authorized for buyer access.')
      }

      login(data.accessToken, data.user)
      navigate('/buyer/dashboard', { replace: true })
    } catch (submitError) {
      setError(submitError.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      quote="Reliable farm-to-stall crate ordering for local vendors and market retailers."
      name="Aling Rosa" 
      role="Fruit stall owner, Carbon Market, Cebu"
    >
      <div className="mx-auto w-full max-w-sm">
        <MobileLogo className="mb-8" />
        {admin && (
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-semibold text-leaf-deep">
            <ShieldIcon />
            Farm administrator
          </span>
        )}
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          {admin ? 'Admin sign in' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-mute">
          {admin
            ? 'Manage stock, prices, and incoming orders.'
            : 'Log in to place and view your orders.'}
        </p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <AuthField
            id="login-identity"
            name="email"
            label="Email address"
            type="email"
            placeholder="you@email.com"
            autoComplete="username"
          />
          <AuthField
            id="login-password"
            name="password"
            label="Password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
          />
          {!admin && (
            <div className="flex justify-end text-sm">
              <a href="#" className="font-medium text-leaf hover:underline">
                Forgot password?
              </a>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : admin ? 'Sign In as Admin' : 'Sign In'}
          </button>
        </form>
        {!admin && (
          <p className="mt-6 text-center text-sm text-mute">
            New buyer?{' '}
            <Link to="/signup" className="font-semibold text-leaf hover:underline">
              Create an account
            </Link>
          </p>
        )}
        <p className="mt-8 border-t border-line pt-6 text-center text-xs text-mute">
          {admin ? 'Not an admin? ' : 'Farm administrator? '}
          <button
            type="button"
            onClick={() => setAdmin((current) => !current)}
            className="font-semibold text-leaf hover:underline"
          >
            {admin ? 'Back to buyer login' : 'Sign in here'}
          </button>
        </p>
      </div>
    </AuthShell>
  )
}
