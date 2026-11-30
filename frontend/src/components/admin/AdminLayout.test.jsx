import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import { fetchCustomerProfile, updateCustomerProfile } from '../../lib/customer.js'
import BuyerProfile from '../../pages/buyer/BuyerProfile.jsx'
import AdminLayout from './AdminLayout.jsx'

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../lib/customer.js', () => ({
  fetchCustomerProfile: vi.fn(),
  updateCustomerProfile: vi.fn(),
}))

const adminProfile = {
  id: 8,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  contactNumber: '09123456789',
}

const auth = {
  token: 'admin-token',
  user: { ...adminProfile, role: 'ADMIN' },
  updateUser: vi.fn(),
  logout: vi.fn(),
}

function renderAdmin() {
  return render(
    <MemoryRouter initialEntries={['/admin/dashboard']}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<p>Admin dashboard</p>} />
          <Route path="profile" element={<BuyerProfile admin />} />
        </Route>
        <Route path="/login" element={<p>Login page</p>} />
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

describe('admin profile', () => {
  it('signs out from the sidebar and returns to login', () => {
    renderAdmin()

    const sidebar = screen.getByRole('complementary')
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Sign out' }))

    expect(auth.logout).toHaveBeenCalledOnce()
    expect(screen.getByText('Login page')).toBeTruthy()
  })

  it('shows first name, initials, and navigates to the profile editor from the card', async () => {
    fetchCustomerProfile.mockResolvedValue(adminProfile)
    renderAdmin()

    expect(screen.getByText('AL')).toBeTruthy()
    expect(screen.getByText('Ada')).toBeTruthy()
    expect(screen.queryByText('Ada Lovelace')).toBeNull()
    expect(screen.getByText('ada@example.com')).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Edit admin profile' }))
    expect(await screen.findByRole('heading', { name: 'Edit your profile' })).toBeTruthy()
    expect(await screen.findByLabelText('Full name')).toHaveProperty('value', 'Ada Lovelace')
    expect(screen.getByRole('heading', { name: 'Admin profile' })).toBeTruthy()
    expect(fetchCustomerProfile).toHaveBeenCalledWith('admin-token')
  })

  it('uses admin wording and saves all profile fields with a replacement token', async () => {
    fetchCustomerProfile.mockResolvedValue(adminProfile)
    updateCustomerProfile.mockResolvedValue({
      profile: {
        ...adminProfile,
        name: 'Ada Byron',
        email: 'ada.byron@example.com',
        contactNumber: '+1 (555) 123-4567',
      },
      accessToken: 'replacement-admin-token',
    })
    renderAdmin()

    fireEvent.click(screen.getByRole('link', { name: 'Edit admin profile' }))
    fireEvent.change(await screen.findByLabelText('Full name'), {
      target: { value: 'Ada Byron' },
    })
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada.byron@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Phone / contact number'), {
      target: { value: '+1 (555) 123-4567' },
    })

    expect(screen.getByText(
      'Update the name and contact details associated with your administrator account.',
    )).toBeTruthy()
    expect(screen.queryByText(
      'Update the name and contact details associated with your customer account.',
    )).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Your profile was updated. Use your new email address the next time you sign in.',
    )
    expect(updateCustomerProfile).toHaveBeenCalledWith('admin-token', {
      name: 'Ada Byron',
      email: 'ada.byron@example.com',
      contactNumber: '+1 (555) 123-4567',
    })
    expect(auth.updateUser).toHaveBeenLastCalledWith({
      ...adminProfile,
      name: 'Ada Byron',
      email: 'ada.byron@example.com',
      contactNumber: '+1 (555) 123-4567',
    }, 'replacement-admin-token')
  })
})
