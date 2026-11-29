import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './Dashboard.jsx'

const mocks = vi.hoisted(() => ({
  fetchAdminDashboard: vi.fn(),
}))

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => ({ token: 'test-token' }),
}))

vi.mock('../../lib/admin.js', () => ({
  fetchAdminDashboard: mocks.fetchAdminDashboard,
}))

const dashboard = {
  statistics: {
    totalProducts: 4,
    totalAvailableCrates: 8,
    pendingOrders: 2,
    approvedOrders: 1,
    completedOrders: 3,
    totalSales: 1234.5,
  },
  payments: {
    gcashPendingVerification: 1,
    codUnpaid: 2,
    paidOrders: 3,
    legacyUnrecorded: 0,
  },
  inventory: {
    availableCrates: 8,
    reservedCrates: 2,
    soldCrates: 5,
    productsWithNoAvailableCrates: 1,
  },
  deliveries: {
    scheduledToday: 2,
    preparing: 1,
    outForDelivery: 1,
    completed: 4,
  },
  period: 'daily',
  sales: [{ date: '2026-11-29', total: 99.5 }],
  recentOrders: [{
    id: 21,
    customerName: 'Customer Example',
    orderDate: '2026-11-29T08:30:00Z',
    totalPrice: 99.5,
    status: 'COMPLETED',
    paymentStatus: 'PAID',
  }],
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mocks.fetchAdminDashboard.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('admin dashboard', () => {
  it('shows loading without placeholder statistics and keeps the period selector available', async () => {
    let resolveDashboard
    mocks.fetchAdminDashboard.mockReturnValue(new Promise((resolve) => {
      resolveDashboard = resolve
    }))
    renderDashboard()

    expect(screen.getByRole('status').textContent).toContain('Loading dashboard data')
    expect(screen.getByRole('combobox', { name: 'Sales chart period' })).toBeTruthy()
    expect(screen.queryByText('Pending orders')).toBeNull()

    resolveDashboard(dashboard)
    expect(await screen.findByText('Customer Example')).toBeTruthy()
  })

  it('renders actual dashboard totals, recent orders, and sales', async () => {
    mocks.fetchAdminDashboard.mockResolvedValue(dashboard)
    renderDashboard()

    expect(await screen.findByText('Customer Example')).toBeTruthy()
    expect(screen.getByText('₱1,234.50')).toBeTruthy()
    expect(screen.getByText('Pending orders')).toBeTruthy()
    expect(screen.getByText('Deliveries scheduled today')).toBeTruthy()
    expect(screen.getByText('GCash pending verification')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'daily completed-order sales chart' })).toBeTruthy()
    expect(mocks.fetchAdminDashboard).toHaveBeenCalledWith('test-token', 'daily')
  })

  it('shows explicit empty states when the database has no orders or sales', async () => {
    mocks.fetchAdminDashboard.mockResolvedValue({
      ...dashboard,
      sales: [],
      recentOrders: [],
    })
    renderDashboard()

    expect(await screen.findByText('No orders have been placed yet.')).toBeTruthy()
    expect(screen.getByText('No sales data is available for this period.')).toBeTruthy()
  })

  it('reloads sales data when the period changes', async () => {
    mocks.fetchAdminDashboard.mockResolvedValue(dashboard)
    renderDashboard()
    await screen.findByText('Customer Example')

    fireEvent.change(screen.getByRole('combobox', { name: 'Sales chart period' }), {
      target: { value: 'weekly' },
    })

    await waitFor(() => {
      expect(mocks.fetchAdminDashboard).toHaveBeenLastCalledWith('test-token', 'weekly')
    })
  })

  it('offers retry after a load error', async () => {
    mocks.fetchAdminDashboard
      .mockRejectedValueOnce(new Error('Dashboard unavailable'))
      .mockResolvedValueOnce(dashboard)
    renderDashboard()

    expect((await screen.findByRole('alert')).textContent).toContain('Dashboard unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Customer Example')).toBeTruthy()
    expect(mocks.fetchAdminDashboard).toHaveBeenCalledTimes(2)
  })
})
