import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthPasswordField from '../../components/auth/AuthPasswordField.jsx'
import AuthSubmitButton from '../../components/auth/AuthSubmitButton.jsx'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import { apiFetch } from '../../lib/api.js'

export default function BuyerSignup() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submittingRef = useRef(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current) return

    const form = event.currentTarget
    submittingRef.current = true
    setError('')
    setSuccess('')
    setLoading(true)

    const formData = new FormData(form)
    const password = formData.get('password')
    if (password !== formData.get('confirmPassword')) {
      setError('Passwords do not match.')
      submittingRef.current = false
      setLoading(false)
      return
    }

    const requestData = {
      name: formData.get('ownerName'),
      businessName: formData.get('businessName'),
      contactNumber: formData.get('contactNumber'),
      email: formData.get('email'),
      password,
    }

    try {
      const response = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            'Registration failed. Please try again.',
        )
      }

      setSuccess(data.message || 'Account created successfully!')
      form.reset()
    } catch (submitError) {
      setError(submitError.message || 'Unable to connect to the server.')
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      stamp="New buyer"
      title="Create your buyer account"
      description="For market vendors and wholesale buyers ordering from Diaquino Lakatan Supply."
      footer={
        <>
          Already registered?{' '}
          <Link
            to="/login"
            className="font-bold text-forest underline underline-offset-4"
          >
            Sign in
          </Link>
        </>
      }
    >
        <form onSubmit={handleSubmit} aria-busy={loading}>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <AuthField
              id="signup-business"
              name="businessName"
              label="Business name"
              placeholder="Rosa Fruit Stall"
              autoComplete="organization"
            />
            <AuthField
              id="signup-owner"
              name="ownerName"
              label="Owner name"
              placeholder="Rosa Santos"
              autoComplete="name"
            />
            <AuthField
              id="signup-email"
              name="email"
              label="Email address"
              type="email"
              placeholder="you@email.com"
              autoComplete="email"
            />
            <AuthField
              id="signup-phone"
              name="contactNumber"
              label="Phone"
              type="tel"
              placeholder="0917 000 0000"
              autoComplete="tel"
            />
            <AuthPasswordField
              id="signup-password"
              name="password"
              label="Password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              disabled={loading}
            />
            <AuthPasswordField
              id="signup-confirm-password"
              name="confirmPassword"
              label="Confirm password"
              placeholder="Enter your password again"
              autoComplete="new-password"
              minLength={8}
              disabled={loading}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 text-sm font-medium text-red-700"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="mt-4 text-sm font-medium text-forest"
            >
              {success}
            </p>
          )}

          <AuthSubmitButton
            label="Create Account"
            loadingLabel="Creating Account..."
            loading={loading}
            className="mt-6"
          />
        </form>
    </AuthLayout>
  )
}
