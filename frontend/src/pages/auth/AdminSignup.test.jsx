import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminSignup from './AdminSignup.jsx'

afterEach(cleanup)

describe('admin signup', () => {
  it('requires an invitation code and allows both passwords to be shown', () => {
    render(
      <MemoryRouter>
        <AdminSignup />
      </MemoryRouter>,
    )

    const form = screen
      .getByRole('button', { name: 'Create admin account' })
      .closest('form')
    const invitationCode = screen.getByLabelText('Invitation code')
    const password = screen.getByLabelText('Password')
    const confirmPassword = screen.getByLabelText('Confirm password')

    expect(invitationCode.required).toBe(true)
    expect(form.checkValidity()).toBe(false)

    fireEvent.click(password.parentElement.querySelector('button'))
    fireEvent.click(confirmPassword.parentElement.querySelector('button'))
    expect(password.type).toBe('text')
    expect(confirmPassword.type).toBe('text')
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe(
      '/admin/login',
    )
  })

  it('rejects mismatched passwords and does not claim registration succeeded', () => {
    render(
      <MemoryRouter>
        <AdminSignup />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'admin-password' },
    })
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'different-password' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Create admin account' }).closest('form'),
    )

    expect(screen.getByRole('alert').textContent).toBe('Passwords do not match.')
  })

  it('shows that invite verification awaits backend support', () => {
    render(
      <MemoryRouter>
        <AdminSignup />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'admin-password' },
    })
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'admin-password' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Create admin account' }).closest('form'),
    )

    expect(screen.getByRole('alert').textContent).toContain(
      'Invitation verification requires backend support.',
    )
  })
})
