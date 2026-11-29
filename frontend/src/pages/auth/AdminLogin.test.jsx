import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminLogin from './AdminLogin.jsx'

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  login: vi.fn(),
  navigate: vi.fn(),
}))

vi.mock('../../lib/api.js', () => ({
  apiFetch: mocks.apiFetch,
}))

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => ({ login: mocks.login }),
}))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  }
})

beforeEach(() => {
  mocks.apiFetch.mockReset()
  mocks.login.mockReset()
  mocks.navigate.mockReset()
})

afterEach(cleanup)

function renderAdminLogin() {
  render(
    <MemoryRouter>
      <AdminLogin />
    </MemoryRouter>,
  )
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('Email address'), {
    target: { value: 'admin@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'admin-password' },
  })
}

function submitForm() {
  fireEvent.submit(
    screen.getByRole('button', { name: 'Sign In as Admin' }).closest('form'),
  )
}

function loginResponse({ status = 200, data, ok = status < 400 }) {
  return {
    ok,
    status,
    json: async () => data,
  }
}

describe('admin login', () => {
  it('posts credentials to the shared login endpoint and redirects administrators', async () => {
    const user = { role: 'ADMIN' }
    mocks.apiFetch.mockResolvedValue(
      loginResponse({
        data: {
          accessToken: 'admin-token',
          user,
        },
      }),
    )
    renderAdminLogin()

    expect(
      screen.getByRole('link', { name: 'Back to buyer login' }).getAttribute('href'),
    ).toBe('/login')
    fillCredentials()
    submitForm()

    await waitFor(() => {
      expect(mocks.apiFetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@example.com',
          password: 'admin-password',
        }),
      })
      expect(mocks.login).toHaveBeenCalledWith('admin-token', user)
      expect(mocks.navigate).toHaveBeenCalledWith('/admin/dashboard', {
        replace: true,
      })
    })
  })

  it('rejects a CUSTOMER account without authenticating or redirecting', async () => {
    mocks.apiFetch.mockResolvedValue(
      loginResponse({
        data: {
          accessToken: 'customer-token',
          user: { role: 'CUSTOMER' },
        },
      }),
    )
    renderAdminLogin()
    fillCredentials()
    submitForm()

    expect((await screen.findByRole('alert')).textContent).toBe(
      'This account is not authorized for administrator access.',
    )
    expect(mocks.login).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('rejects accounts with an unexpected role', async () => {
    mocks.apiFetch.mockResolvedValue(
      loginResponse({
        data: {
          accessToken: 'unexpected-token',
          user: { role: 'SUPPORT' },
        },
      }),
    )
    renderAdminLogin()
    fillCredentials()
    submitForm()

    expect((await screen.findByRole('alert')).textContent).toBe(
      'This account is not authorized for administrator access.',
    )
    expect(mocks.login).not.toHaveBeenCalled()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('shows an authentication error for invalid credentials', async () => {
    mocks.apiFetch.mockResolvedValue(
      loginResponse({
        status: 401,
        data: { message: 'Invalid email or password.' },
      }),
    )
    renderAdminLogin()
    fillCredentials()
    submitForm()

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Invalid email or password.',
    )
    expect(mocks.login).not.toHaveBeenCalled()
  })

  it('does not label other 401 errors as invalid credentials', async () => {
    mocks.apiFetch.mockResolvedValue(
      loginResponse({
        status: 401,
        data: { message: 'Authentication service unavailable.' },
      }),
    )
    renderAdminLogin()
    fillCredentials()
    submitForm()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Authentication service unavailable.')
    expect(alert.textContent).not.toContain('Invalid email or password.')
  })

  it('shows loading feedback and prevents repeated submissions', async () => {
    let resolveResponse
    mocks.apiFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveResponse = resolve
        }),
    )
    renderAdminLogin()
    fillCredentials()
    submitForm()

    const submitButton = screen.getByRole('button', { name: 'Signing in...' })
    expect(submitButton.disabled).toBe(true)
    expect(submitButton.closest('form').getAttribute('aria-busy')).toBe('true')

    fireEvent.submit(submitButton.closest('form'))
    expect(mocks.apiFetch).toHaveBeenCalledTimes(1)

    resolveResponse(
      loginResponse({
        data: { accessToken: 'admin-token', user: { role: 'ADMIN' } },
      }),
    )
    await waitFor(() => {
      expect(mocks.navigate).toHaveBeenCalledWith('/admin/dashboard', {
        replace: true,
      })
    })
  })
})
