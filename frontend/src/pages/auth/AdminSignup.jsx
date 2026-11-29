import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthField from '../../components/auth/AuthField.jsx'
import AuthLayout from '../../components/auth/AuthLayout.jsx'
import AuthPasswordField from '../../components/auth/AuthPasswordField.jsx'
import AuthSubmitButton from '../../components/auth/AuthSubmitButton.jsx'

export default function AdminSignup() {
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    if (formData.get('password') !== formData.get('confirmPassword')) {
      setError('Passwords do not match.')
      return
    }

    // TODO: Verify invitation codes and register admins through a backend endpoint.
    setError(
      'Admin registration is not available yet. Invitation verification requires backend support.',
    )
  }

  return (
    <AuthLayout
      stamp="Admin invitation"
      title="Create admin account"
      description="Admin accounts require an invitation from an existing farm administrator."
      footer={
        <>
          Already have an admin account?{' '}
          <Link
            to="/admin/login"
            className="font-bold text-forest underline underline-offset-4"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <AuthField
          id="admin-invitation-code"
          name="invitationCode"
          label="Invitation code"
          placeholder="Enter your invitation code"
          autoComplete="off"
        />
        <AuthField
          id="admin-signup-name"
          name="name"
          label="Full name"
          placeholder="Your name"
          autoComplete="name"
        />
        <AuthField
          id="admin-signup-email"
          name="email"
          label="Email address"
          type="email"
          placeholder="you@email.com"
          autoComplete="email"
        />
        <AuthPasswordField
          id="admin-signup-password"
          name="password"
          label="Password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
        />
        <AuthPasswordField
          id="admin-signup-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          placeholder="Enter your password again"
          autoComplete="new-password"
          minLength={8}
        />
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <AuthSubmitButton
          label="Create admin account"
          loadingLabel="Creating account..."
          loading={false}
        />
      </form>
    </AuthLayout>
  )
}
