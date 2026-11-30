import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import CustomerWorkspace from '../../components/customer/CustomerWorkspace.jsx'
import { fetchCustomerProfile, updateCustomerProfile } from '../../lib/customer.js'

const EMPTY_PROFILE = {
  name: '',
  email: '',
  contactNumber: '',
}

function ProfileField({ id, label, type = 'text', value, onChange, ...inputProps }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input
        {...inputProps}
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-leaf focus:ring-2 focus:ring-leaf/20"
      />
    </label>
  )
}

export default function BuyerProfile({ admin = false }) {
  const { token, user, updateUser, logout } = useAuth()
  const navigate = useNavigate()
  const profileDescription = admin
    ? 'Update the name and contact details associated with your administrator account.'
    : 'Update the name and contact details associated with your customer account.'
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(EMPTY_PROFILE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const submittingRef = useRef(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    fetchCustomerProfile(token)
      .then((currentProfile) => {
        if (!active) return
        setProfile(currentProfile)
        setForm({
          name: currentProfile.name,
          email: currentProfile.email,
          contactNumber: currentProfile.contactNumber || '',
        })
        updateUser(currentProfile)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load your profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [retryCount, token, updateUser])

  function changeField(event) {
    const { name, value } = event.currentTarget
    setForm((current) => ({ ...current, [name]: value }))
    setFormError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current || saving) return

    submittingRef.current = true
    setSaving(true)
    setFormError('')
    setSuccess('')

    try {
      const result = await updateCustomerProfile(token, {
        name: form.name,
        email: form.email,
        contactNumber: form.contactNumber,
      })
      setProfile(result.profile)
      setForm({
        name: result.profile.name,
        email: result.profile.email,
        contactNumber: result.profile.contactNumber || '',
      })
      updateUser(result.profile, result.accessToken)
      setSuccess(
        result.accessToken
          ? 'Your profile was updated. Use your new email address the next time you sign in.'
          : 'Your profile was updated successfully.',
      )
    } catch (error) {
      setFormError(error.message || 'Unable to save your profile. Please try again.')
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  function goToSection(section) {
    if (admin) {
      navigate('/admin/dashboard')
    } else {
      navigate('/buyer/dashboard', { state: { section } })
    }
  }

  function retryProfileLoad() {
    setLoading(true)
    setLoadError('')
    setRetryCount((count) => count + 1)
  }

  const content = (
    <div className="mx-auto max-w-2xl">
        <section className="rounded-xl border border-line bg-white p-5 sm:p-7">
          <div className="mb-6">
            <p className="text-sm font-semibold text-leaf">Account settings</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
              Edit your profile
            </h2>
            <p className="mt-2 text-sm text-mute">
              {profileDescription}
            </p>
          </div>

          {loading ? (
            <p role="status" className="py-6 text-sm text-mute">Loading your profile...</p>
          ) : loadError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p role="alert">{loadError}</p>
              <button
                type="button"
                onClick={retryProfileLoad}
                className="mt-3 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} aria-busy={saving} className="space-y-5">
              <ProfileField
                id="name"
                label="Full name"
                autoComplete="name"
                maxLength={100}
                required
                value={form.name}
                onChange={changeField}
              />
              <ProfileField
                id="email"
                label="Email address"
                type="email"
                autoComplete="email"
                maxLength={150}
                required
                value={form.email}
                onChange={changeField}
              />
              <ProfileField
                id="contactNumber"
                label="Phone / contact number"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={form.contactNumber}
                onChange={changeField}
              />
              <p className="-mt-2 text-xs text-mute">
                If you change your email, it will also become your sign-in email.
              </p>

              {formError && <p role="alert" className="text-sm font-medium text-red-700">{formError}</p>}
              {success && <p role="status" className="text-sm font-medium text-leaf-deep">{success}</p>}

              <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => goToSection('dashboard')}
                  className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          )}
        </section>
    </div>
  )

  if (admin) return content

  return (
    <CustomerWorkspace
      section="profile"
      user={profile || user}
      onNavigate={goToSection}
      onLogout={() => {
        logout()
        navigate('/login', { replace: true })
      }}
    >
      {content}
    </CustomerWorkspace>
  )
}
