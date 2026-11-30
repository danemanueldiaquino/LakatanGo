import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import CustomerLayout from './CustomerLayout.jsx'

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: vi.fn(),
}))

function DashboardPage() {
  const { section } = useOutletContext()
  return <p>Dashboard section: {section}</p>
}

function ProfilePage() {
  const { onNavigate } = useOutletContext()
  return (
    <div>
      <p>Customer profile route</p>
      <button type="button" onClick={() => onNavigate('orders')}>Back to orders</button>
    </div>
  )
}

afterEach(cleanup)

describe('customer layout route transitions', () => {
  it('keeps the sidebar mounted and selected section when moving between routes', async () => {
    useAuth.mockReturnValue({
      user: { name: 'Ada Lovelace', email: 'ada@example.com' },
      logout: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/buyer/dashboard']}>
        <Routes>
          <Route path="/buyer" element={<CustomerLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    const sidebar = screen.getByRole('complementary')
    fireEvent.click(screen.getByRole('link', { name: 'Edit customer profile' }))
    expect(await screen.findByText('Customer profile route')).toBeTruthy()
    expect(screen.getByRole('complementary')).toBe(sidebar)

    fireEvent.click(screen.getByRole('button', { name: 'Back to orders' }))
    expect(await screen.findByText('Dashboard section: orders')).toBeTruthy()
    expect(screen.getByRole('complementary')).toBe(sidebar)
    expect(screen.getByRole('button', { name: 'My Orders' }).getAttribute('aria-current')).toBe('page')
  })

  it('clears the session and navigates to login when the customer signs out', async () => {
    const logout = vi.fn()
    useAuth.mockReturnValue({
      user: { name: 'Ada Lovelace', email: 'ada@example.com' },
      logout,
    })

    render(
      <MemoryRouter initialEntries={['/buyer/dashboard']}>
        <Routes>
          <Route path="/buyer" element={<CustomerLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
          </Route>
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('Login page')).toBeTruthy()
    expect(logout).toHaveBeenCalledOnce()
  })
})
