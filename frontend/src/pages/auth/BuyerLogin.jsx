import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthPasswordField from '../../components/auth/AuthPasswordField.jsx'
import AuthSubmitButton from '../../components/auth/AuthSubmitButton.jsx'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import { apiFetch } from '../../lib/api.js'

export default function BuyerLogin() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const submittingRef = useRef(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current) return

    submittingRef.current = true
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

      if (data.user.role !== 'CUSTOMER') {
        throw new Error('This account is not authorized for buyer access.')
      }

      login(data.accessToken, data.user)
      navigate('/buyer/dashboard', { replace: true })
    } catch (submitError) {
      setError(submitError.message || 'Unable to connect to the server.')
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      stamp="Buyer"
      title="Buyer login"
      description="Log in to place and view your orders."
      footer={
        <>
          <p>
            New buyer?{' '}
            <Link
              to="/signup"
              className="font-bold text-forest underline underline-offset-4"
            >
              Sign up
            </Link>
          </p>
          <p className="mt-2">
            Farm administrator?{' '}
            <Link
              to="/admin/login"
              className="font-bold text-forest underline underline-offset-4"
            >
              Admin sign in
            </Link>
          </p>
        </>
      }
    >
        <form
          onSubmit={handleSubmit}
          aria-busy={loading}
          className="mt-8 space-y-5"
        >
          <AuthField
            id="login-identity"
            name="email"
            label="Email address"
            type="email"
            placeholder="you@email.com"
            autoComplete="username"
          />
          <AuthPasswordField
            id="login-password"
            name="password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={loading}
          />
          {error && (
            <p
              role="alert"
              className="text-sm font-medium text-red-700"
            >
              {error}
            </p>
          )}
          <AuthSubmitButton
            label="Sign In"
            loadingLabel="Signing in..."
            loading={loading}
          />
        </form>
    </AuthLayout>
  )
}
