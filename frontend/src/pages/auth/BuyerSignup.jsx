
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthShell, { MobileLogo } from '../../components/auth/AuthShell.jsx'

export default function BuyerSignup() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget

    setError('')
    setSuccess('')
    setLoading(true)

    const formData = new FormData(form)

    const requestData = {
      name: formData.get('fullName'),
      businessName: formData.get('businessName'),
      marketArea: formData.get('marketArea'),
      contactNumber: formData.get('contactNumber'),
      email: formData.get('email'),
      password: formData.get('password'),
    }

    try {
      const response = await fetch(
        'http://localhost:8080/api/auth/register',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestData),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          'Registration failed. Please try again.'
        )
      }

      setSuccess(data.message || 'Account created successfully!')
      form.reset()

    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      quote="I check today’s stock and prices on my phone, then order by the crate. Much easier than messaging back and forth."
      name="Mang Dodong"
      role="Fruit vendor, Colon Street Market, Cebu"
    >
      <div className="mx-auto w-full max-w-md py-2">
        <MobileLogo className="mb-6" />

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Create your buyer account
        </h1>

        <p className="mt-2 text-sm text-mute">
          For market vendors and wholesale buyers ordering from Diaquino Lakatan Supply.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <AuthField
                id="signup-name"
                name="fullName"
                label="Full name"
                placeholder="Rosa Santos"
                autoComplete="name"
              />
            </div>

            <div className="sm:col-span-2">
              <AuthField
                id="signup-business"
                name="businessName"
                label="Business or stall name"
                placeholder="Aling Rosa’s Fruit Stall"
                autoComplete="organization"
              />
            </div>

            <AuthField
              id="signup-market"
              name="marketArea"
              label="Market area"
              placeholder="Carbon Market, Cebu City"
              autoComplete="address-level2"
            />

            <AuthField
              id="signup-phone"
              name="contactNumber"
              label="Contact number"
              type="tel"
              placeholder="0917 000 0000"
              autoComplete="tel"
            />

            <div className="sm:col-span-2">
              <AuthField
                id="signup-email"
                name="email"
                label="Email"
                type="email"
                placeholder="you@email.com"
                autoComplete="email"
              />
            </div>

            <div className="sm:col-span-2">
              <AuthField
                id="signup-password"
                name="password"
                label="Password"
                type="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-mute">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-leaf hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
  