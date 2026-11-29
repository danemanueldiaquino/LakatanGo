import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import AuthPasswordField from '../../components/auth/AuthPasswordField.jsx'
import AuthSubmitButton from '../../components/auth/AuthSubmitButton.jsx'
import { apiFetch } from '../../lib/api.js'

export default function AdminLogin() {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password'),
        }),
      })
      const data = await response.json().catch(() => null)

      if (
        response.status === 401 &&
        data?.message === 'Invalid email or password.'
      ) {
        throw new Error('Invalid email or password.')
      }
      if (response.status === 401) {
        throw new Error(data?.message || 'Unable to authenticate. Please try again.')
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
      if (data.user.role !== 'ADMIN') {
        throw new Error('This account is not authorized for administrator access.')
      }

      login(data.accessToken, data.user)
      navigate('/admin/dashboard', { replace: true })
    } catch (submitError) {
      setError(submitError.message || 'Unable to connect to the server.')
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      stamp="Farm administrator"
      title="Admin sign in"
      description="Manage stock, prices, and incoming orders."
      footer={
        <>
          <p>
            Have an invitation?{' '}
            <Link
              to="/admin/signup"
              className="font-bold text-forest underline underline-offset-4"
            >
              Sign up
            </Link>
          </p>
          <p className="mt-2">
            Not an admin?{' '}
            <Link
              to="/login"
              className="font-bold text-forest underline underline-offset-4"
            >
              Back to buyer login
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleSubmit} aria-busy={loading} className="mt-8 space-y-5">
        <AuthField
          id="admin-email"
          name="email"
          label="Email address"
          type="email"
          placeholder="you@email.com"
          autoComplete="username"
        />
        <AuthPasswordField
          id="admin-password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          disabled={loading}
        />
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <AuthSubmitButton
          label="Sign In as Admin"
          loadingLabel="Signing in..."
          loading={loading}
        />
      </form>
    </AuthLayout>
  )
}
