import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import BuyerSignup from './BuyerSignup.jsx'

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
}))

vi.mock('../../lib/api.js', () => ({
  apiFetch: mocks.apiFetch,
}))

function renderSignup() {
  render(
    <MemoryRouter>
      <BuyerSignup />
    </MemoryRouter>,
  )
}

function fillSignupForm() {
  const fields = [
    ['Business name', 'Rosa Fruit Stall'],
    ['Owner name', 'Rosa Santos'],
    ['Phone', '09170000000'],
    ['Email address', 'buyer@example.com'],
    ['Password', 'correct-horse-battery'],
    ['Confirm password', 'correct-horse-battery'],
  ]

  fields.forEach(([label, value]) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  })
}

beforeEach(() => {
  mocks.apiFetch.mockReset()
})

afterEach(cleanup)

describe('buyer signup', () => {
  it('requires all fields and allows password visibility to be toggled', () => {
    renderSignup()

    const form = screen.getByRole('button', { name: 'Create Account' }).closest('form')
    const password = screen.getByLabelText('Password')
    const confirmPassword = screen.getByLabelText('Confirm password')
    expect(form.checkValidity()).toBe(false)
    expect(password.required).toBe(true)
    expect(password.minLength).toBe(8)
    expect(confirmPassword.required).toBe(true)
    expect(mocks.apiFetch).not.toHaveBeenCalled()

    const visibilityButtons = screen.getAllByRole('button', {
      name: 'Show password',
    })
    fireEvent.click(visibilityButtons[0])
    expect(password.type).toBe('text')
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password.type).toBe('password')
    fireEvent.click(confirmPassword.parentElement.querySelector('button'))
    expect(confirmPassword.type).toBe('text')
  })

  it('shows loading feedback, prevents duplicate registration, and submits the existing payload', async () => {
    let resolveResponse
    mocks.apiFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveResponse = resolve
        }),
    )
    renderSignup()
    fillSignupForm()

    const form = screen.getByRole('button', { name: 'Create Account' }).closest('form')
    fireEvent.submit(form)
    const submitButton = screen.getByRole('button', { name: 'Creating Account...' })
    expect(submitButton.disabled).toBe(true)
    expect(form.getAttribute('aria-busy')).toBe('true')

    fireEvent.submit(form)
    expect(mocks.apiFetch).toHaveBeenCalledTimes(1)

    resolveResponse({
      ok: true,
      json: async () => ({ message: 'Your account is ready.' }),
    })
    expect((await screen.findByRole('status')).textContent).toBe(
      'Your account is ready.',
    )
    expect(mocks.apiFetch).toHaveBeenCalledWith(
      '/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Rosa Santos',
          businessName: 'Rosa Fruit Stall',
          contactNumber: '09170000000',
          email: 'buyer@example.com',
          password: 'correct-horse-battery',
        }),
      },
    )
    await waitFor(() => expect(submitButton.disabled).toBe(false))
    expect(screen.getByLabelText('Owner name').value).toBe('')
  })

  it('displays signup errors returned by the server', async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      json: async () => ({ message: 'That email is already registered.' }),
    })
    renderSignup()
    fillSignupForm()

    const form = screen.getByRole('button', { name: 'Create Account' }).closest('form')
    fireEvent.submit(form)

    expect((await screen.findByRole('alert')).textContent).toBe(
      'That email is already registered.',
    )
  })

  it('rejects mismatched passwords without sending registration data', async () => {
    renderSignup()
    fillSignupForm()
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'different-password' },
    })

    fireEvent.submit(
      screen.getByRole('button', { name: 'Create Account' }).closest('form'),
    )

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Passwords do not match.',
    )
    expect(mocks.apiFetch).not.toHaveBeenCalled()
  })
})
