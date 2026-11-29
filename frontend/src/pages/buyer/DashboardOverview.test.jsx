import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardOverview from './DashboardOverview.jsx'

const mocks = vi.hoisted(() => ({
  fetchCustomerDashboard: vi.fn(),
}))

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => ({ token: 'customer-token' }),
}))

vi.mock('../../lib/customer.js', () => ({
  fetchCustomerDashboard: mocks.fetchCustomerDashboard,
}))

const dashboard = {
  activeOrders: 2,
  volumeThisMonthKg: 32.5,
  arrivingToday: 3,
  awaitingPayment: 1,
  recentOrders: [{
    id: 401,
    orderDate: '2026-11-29T08:30:00Z',
    totalPrice: 1000,
    status: 'APPROVED',
    paymentMethod: 'GCASH',
    paymentStatus: 'PENDING_VERIFICATION',
    items: [
      { id: 1, productName: 'Lakatan banana', crateWeightKg: 12.5 },
      { id: 2, productName: 'Cavendish banana', crateWeightKg: 20 },
    ],
  }],
}

function renderDashboard() {
  return render(
    <DashboardOverview
      products={[]}
      loading={false}
      error=""
      onRetry={() => {}}
      onViewCatalog={() => {}}
      onViewOrders={() => {}}
    />,
  )
}

beforeEach(() => {
  mocks.fetchCustomerDashboard.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('customer dashboard', () => {
  it('loads authenticated customer statistics and recent order records', async () => {
    mocks.fetchCustomerDashboard.mockResolvedValue(dashboard)
    renderDashboard()

    expect(await screen.findByText('2', { selector: 'p' })).toBeTruthy()
    expect(screen.getByText('32.5 kg')).toBeTruthy()
    expect(screen.getByText('Arriving Today').closest('section').textContent).toContain('3')
    expect(screen.getByText('Lakatan banana')).toBeTruthy()
    expect(screen.getByText('Cavendish banana')).toBeTruthy()
    expect(screen.getByText('12.5 kg')).toBeTruthy()
    expect(screen.getByText('20 kg')).toBeTruthy()
    expect(screen.getByText('₱1,000.00')).toBeTruthy()
    expect(screen.getByText('GCash')).toBeTruthy()
    expect(screen.getByText('Awaiting Verification')).toBeTruthy()
    expect(mocks.fetchCustomerDashboard).toHaveBeenCalledWith('customer-token')
  })

  it('shows loading, an error, and retries the dashboard request', async () => {
    let rejectRequest
    mocks.fetchCustomerDashboard
      .mockReturnValueOnce(new Promise((resolve, reject) => {
        rejectRequest = reject
      }))
      .mockResolvedValueOnce(dashboard)
    renderDashboard()

    expect(screen.getByRole('status').textContent).toContain('Loading your dashboard')
    rejectRequest(new Error('Dashboard unavailable'))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Dashboard unavailable')

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Lakatan banana')).toBeTruthy()
    expect(mocks.fetchCustomerDashboard).toHaveBeenCalledTimes(2)
  })

  it('shows an empty state and does not fabricate arrival dates for empty data', async () => {
    mocks.fetchCustomerDashboard.mockResolvedValue({
      activeOrders: 0,
      volumeThisMonthKg: 0,
      arrivingToday: 0,
      awaitingPayment: 0,
      recentOrders: [],
    })
    renderDashboard()

    expect(await screen.findByText('You have not placed any orders yet.')).toBeTruthy()
    expect(screen.getByText('0 kg')).toBeTruthy()
    expect(screen.getByText('Arriving Today').closest('section').textContent).toContain('0')
  })
})
