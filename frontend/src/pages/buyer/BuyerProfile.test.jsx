import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import CustomerWorkspace from '../../components/customer/CustomerWorkspace.jsx'
import BuyerProfile from './BuyerProfile.jsx'
import { fetchCustomerProfile, updateCustomerProfile } from '../../lib/customer.js'

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../lib/customer.js', () => ({
  fetchCustomerProfile: vi.fn(),
  updateCustomerProfile: vi.fn(),
}))

const initialProfile = {
  id: 42,
  name: 'Dante Caminos Diaquino',
  email: 'dante@example.com',
  contactNumber: '09123456789',
}

const auth = {
  token: 'customer-token',
  user: { ...initialProfile, role: 'CUSTOMER' },
  updateUser: vi.fn(),
  logout: vi.fn(),
}

function renderWorkspace() {
  return render(
    <MemoryRouter initialEntries={['/buyer/dashboard']}>
      <Routes>
        <Route
          path="/buyer/dashboard"
          element={(
            <CustomerWorkspace
              section="dashboard"
              user={auth.user}
              onNavigate={() => {}}
              onLogout={() => {}}
            >
              <p>Dashboard content</p>
            </CustomerWorkspace>
          )}
        />
        <Route path="/buyer/profile" element={<BuyerProfile />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useAuth.mockReturnValue(auth)
  fetchCustomerProfile.mockReset()
  updateCustomerProfile.mockReset()
  auth.updateUser.mockReset()
  auth.logout.mockReset()
})

afterEach(cleanup)

describe('customer profile editing', () => {
  it('keeps every customer navigation item usable and marks My Orders as active', () => {
    const onNavigate = vi.fn()
    render(
      <MemoryRouter>
        <CustomerWorkspace
          section="orders"
          user={auth.user}
          onNavigate={onNavigate}
          onLogout={() => {}}
        >
          <p>Orders content</p>
        </CustomerWorkspace>
      </MemoryRouter>,
    )

    const navigation = screen.getByRole('navigation', { name: 'Customer workspace' })
    const dashboard = screen.getByRole('button', { name: 'Dashboard' })
    const placeOrder = screen.getByRole('button', { name: 'Place Order' })
    const orders = screen.getByRole('button', { name: 'My Orders' })

    expect(navigation.contains(dashboard)).toBe(true)
    expect(navigation.contains(placeOrder)).toBe(true)
    expect(navigation.contains(orders)).toBe(true)
    expect(orders.getAttribute('aria-current')).toBe('page')
    expect(orders.className).toContain('bg-gold-soft')
    expect(orders.className).toContain('min-w-0')
    expect(orders.className).toContain('max-w-full')

    dashboard.focus()
    expect(document.activeElement).toBe(dashboard)
    expect(dashboard.className).toContain('focus-visible:ring-2')
    fireEvent.click(dashboard)
    fireEvent.click(placeOrder)
    fireEvent.click(orders)
    expect(onNavigate.mock.calls).toEqual([
      ['dashboard'],
      ['place-order'],
      ['orders'],
    ])
  })

  it('shows only the first name, preserves initials, and navigates from the whole profile card', async () => {
    fetchCustomerProfile.mockResolvedValue(initialProfile)
    renderWorkspace()

    expect(screen.getByText('DC')).toBeTruthy()
    expect(screen.getAllByText('Dante').length).toBeGreaterThan(0)
    expect(screen.queryByText('Dante Caminos Diaquino')).toBeNull()

    fireEvent.click(screen.getByRole('link', { name: 'Edit customer profile' }))
    expect(await screen.findByRole('heading', { name: 'Edit your profile' })).toBeTruthy()
    expect(fetchCustomerProfile).toHaveBeenCalledWith('customer-token')
  })

  it('uses a safe name and email initials when the customer name is empty', () => {
    render(
      <MemoryRouter>
        <CustomerWorkspace
          section="dashboard"
          user={{ name: '   ', email: 'buyer@example.com' }}
          onNavigate={() => {}}
          onLogout={() => {}}
        >
          <p>Dashboard content</p>
        </CustomerWorkspace>
      </MemoryRouter>,
    )

    expect(screen.getByText('Customer')).toBeTruthy()
    expect(screen.getByText('BE')).toBeTruthy()
  })

  it('keeps short and long emails on one truncated line with the full address in the title', () => {
    const { rerender } = render(
      <MemoryRouter>
        <CustomerWorkspace
          section="dashboard"
          user={{ name: 'Dante Caminos Diaquino', email: 'dante@example.com' }}
          onNavigate={() => {}}
          onLogout={() => {}}
        >
          <p>Dashboard content</p>
        </CustomerWorkspace>
      </MemoryRouter>,
    )

    let email = screen.getByText('dante@example.com')
    expect(email.getAttribute('title')).toBe('dante@example.com')
    expect(email.className).toContain('whitespace-nowrap')
    expect(email.className).toContain('truncate')
    expect(email.parentElement.className).toContain('min-w-0')
    expect(email.closest('a').className).toContain('min-w-0')

    const longEmail = 'dantediaquino.very.long.email.address@example-market.com'
    rerender(
      <MemoryRouter>
        <CustomerWorkspace
          section="dashboard"
          user={{ name: 'Dante Caminos Diaquino', email: longEmail }}
          onNavigate={() => {}}
          onLogout={() => {}}
        >
          <p>Dashboard content</p>
        </CustomerWorkspace>
      </MemoryRouter>,
    )

    email = screen.getByText(longEmail)
    expect(email.getAttribute('title')).toBe(longEmail)
    expect(email.textContent).toBe(longEmail)
    expect(email.className).toContain('whitespace-nowrap')
    expect(email.className).toContain('truncate')
    expect(screen.getByRole('link', { name: 'Edit customer profile' })).toBeTruthy()
  })

  it('loads and prepopulates the current authenticated customer fields', async () => {
    fetchCustomerProfile.mockResolvedValue(initialProfile)
    render(<MemoryRouter><BuyerProfile /></MemoryRouter>)

    expect(screen.getByRole('status').textContent).toContain('Loading your profile')
    expect(await screen.findByLabelText('Full name')).toHaveProperty(
      'value',
      'Dante Caminos Diaquino',
    )
    expect(screen.getByLabelText('Email address')).toHaveProperty('value', 'dante@example.com')
    expect(screen.getByLabelText('Phone / contact number')).toHaveProperty(
      'value',
      '09123456789',
    )
    expect(screen.getByText(
      'Update the name and contact details associated with your customer account.',
    )).toBeTruthy()
    expect(auth.updateUser).toHaveBeenCalledWith(initialProfile)
  })

  it('saves changes, refreshes the session profile, and displays success', async () => {
    fetchCustomerProfile.mockResolvedValue(initialProfile)
    updateCustomerProfile.mockResolvedValue({
      profile: { ...initialProfile, name: 'Dante Caminos', contactNumber: '09170000000' },
      accessToken: null,
    })
    render(<MemoryRouter><BuyerProfile /></MemoryRouter>)

    fireEvent.change(await screen.findByLabelText('Full name'), {
      target: { value: 'Dante Caminos' },
    })
    fireEvent.change(screen.getByLabelText('Phone / contact number'), {
      target: { value: '09170000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Your profile was updated successfully.',
    )
    expect(updateCustomerProfile).toHaveBeenCalledWith('customer-token', {
      name: 'Dante Caminos',
      email: 'dante@example.com',
      contactNumber: '09170000000',
    })
    expect(auth.updateUser).toHaveBeenLastCalledWith(
      { ...initialProfile, name: 'Dante Caminos', contactNumber: '09170000000' },
      null,
    )
  })

  it('replaces the session token and explains sign-in impact when the email changes', async () => {
    fetchCustomerProfile.mockResolvedValue(initialProfile)
    updateCustomerProfile.mockResolvedValue({
      profile: { ...initialProfile, email: 'new@example.com' },
      accessToken: 'replacement-token',
    })
    render(<MemoryRouter><BuyerProfile /></MemoryRouter>)

    fireEvent.change(await screen.findByLabelText('Email address'), {
      target: { value: 'new@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Your profile was updated. Use your new email address the next time you sign in.',
    )
    expect(auth.updateUser).toHaveBeenLastCalledWith(
      { ...initialProfile, email: 'new@example.com' },
      'replacement-token',
    )
  })

  it('displays duplicate-email errors and prevents repeated submissions while saving', async () => {
    fetchCustomerProfile.mockResolvedValue(initialProfile)
    let rejectUpdate
    updateCustomerProfile.mockReturnValue(new Promise((resolve, reject) => {
      rejectUpdate = reject
    }))
    render(<MemoryRouter><BuyerProfile /></MemoryRouter>)

    fireEvent.change(await screen.findByLabelText('Email address'), {
      target: { value: 'taken@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('button', { name: 'Saving...' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Saving...' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Saving...' }))
    expect(updateCustomerProfile).toHaveBeenCalledTimes(1)

    rejectUpdate(new Error('This email address is already registered.'))
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'This email address is already registered.',
      )
    })
  })

  it('shows profile loading failures with a retry action', async () => {
    fetchCustomerProfile
      .mockRejectedValueOnce(new Error('Unable to load your profile.'))
      .mockResolvedValueOnce(initialProfile)
    render(<MemoryRouter><BuyerProfile /></MemoryRouter>)

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Unable to load your profile.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByLabelText('Full name')).toHaveProperty(
      'value',
      'Dante Caminos Diaquino',
    )
  })
})
