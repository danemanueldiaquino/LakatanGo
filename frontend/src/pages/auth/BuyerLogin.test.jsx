import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import BuyerLogin from './BuyerLogin.jsx'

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

function renderLogin() {
  render(
    <MemoryRouter>
      <BuyerLogin />
    </MemoryRouter>,
  )
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('Email address'), {
    target: { value: 'buyer@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'correct-horse-battery' },
  })
}

function submitForm(form = screen.getByRole('button', { name: 'Sign In' }).closest('form')) {
  fireEvent.submit(form)
}

function customerLoginResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      accessToken: 'test-token',
      user: { role: 'CUSTOMER' },
    }),
  }
}

beforeEach(() => {
  mocks.apiFetch.mockReset()
  mocks.login.mockReset()
  mocks.navigate.mockReset()
})

afterEach(cleanup)

describe('customer login', () => {
  it('requires both fields and allows password visibility to be toggled', () => {
    renderLogin()

    const email = screen.getByLabelText('Email address')
    const password = screen.getByLabelText('Password')
    expect(email.required).toBe(true)
    expect(password.required).toBe(true)
    expect(password.form.checkValidity()).toBe(false)
    expect(mocks.apiFetch).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password.type).toBe('text')
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password.type).toBe('password')
  })

  it('shows an authentication error for invalid credentials', async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    })
    renderLogin()
    fillCredentials()
    submitForm()

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Invalid email or password.',
    )
    expect(mocks.login).not.toHaveBeenCalled()
  })

  it('links new buyers to sign up and sends buyer credentials to the login endpoint', async () => {
    mocks.apiFetch.mockResolvedValue(customerLoginResponse())
    renderLogin()
    expect(screen.getByRole('link', { name: 'Sign up' }).getAttribute('href')).toBe(
      '/signup',
    )
    expect(
      screen.getByRole('link', { name: 'Admin sign in' }).getAttribute('href'),
    ).toBe('/admin/login')
    fillCredentials()
    submitForm()

    await waitFor(() => {
      expect(mocks.apiFetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'buyer@example.com',
          password: 'correct-horse-battery',
        }),
      })
      expect(mocks.login).toHaveBeenCalledWith('test-token', { role: 'CUSTOMER' })
      expect(mocks.navigate).toHaveBeenCalledWith('/buyer/dashboard', {
        replace: true,
      })
    })
  })

  it('shows loading feedback, blocks duplicate requests, and completes customer login', async () => {
    let resolveResponse
    mocks.apiFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveResponse = resolve
        }),
    )
    renderLogin()
    fillCredentials()
    submitForm()

    const submitButton = screen.getByRole('button', { name: 'Signing in...' })
    expect(submitButton.disabled).toBe(true)
    expect(submitButton.closest('form').getAttribute('aria-busy')).toBe('true')

    submitForm(submitButton.closest('form'))
    expect(mocks.apiFetch).toHaveBeenCalledTimes(1)

    resolveResponse(customerLoginResponse())
    await waitFor(() => {
      expect(mocks.apiFetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'buyer@example.com',
          password: 'correct-horse-battery',
        }),
      })
      expect(mocks.login).toHaveBeenCalledWith('test-token', { role: 'CUSTOMER' })
      expect(mocks.navigate).toHaveBeenCalledWith('/buyer/dashboard', {
        replace: true,
      })
    })
  })
})
