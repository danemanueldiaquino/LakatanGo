import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ManageDeliveries from './ManageDeliveries.jsx'

const mocks = vi.hoisted(() => ({
  fetchAdminDeliveries: vi.fn(),
  scheduleAdminDelivery: vi.fn(),
  updateAdminDeliveryDate: vi.fn(),
  updateAdminDeliveryNotes: vi.fn(),
  updateAdminDeliveryStatus: vi.fn(),
}))

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => ({ token: 'admin-token' }),
}))

vi.mock('../../lib/admin.js', () => ({
  fetchAdminDeliveries: mocks.fetchAdminDeliveries,
  scheduleAdminDelivery: mocks.scheduleAdminDelivery,
  updateAdminDeliveryDate: mocks.updateAdminDeliveryDate,
  updateAdminDeliveryNotes: mocks.updateAdminDeliveryNotes,
  updateAdminDeliveryStatus: mocks.updateAdminDeliveryStatus,
}))

const order = {
  id: 81,
  customerName: 'Buyer Example',
  contactNumber: '09123456789',
  deliveryAddress: 'Market address',
  totalPrice: 1250,
  status: 'APPROVED',
  expectedDeliveryDate: null,
  deliveryStatus: null,
  deliveryNotes: null,
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset())
  mocks.fetchAdminDeliveries.mockResolvedValue([order])
  mocks.scheduleAdminDelivery.mockResolvedValue({})
  mocks.updateAdminDeliveryDate.mockResolvedValue({})
  mocks.updateAdminDeliveryNotes.mockResolvedValue({})
  mocks.updateAdminDeliveryStatus.mockResolvedValue({})
})

afterEach(() => {
  cleanup()
})

describe('admin delivery management', () => {
  it('lists approved orders and schedules them with the selected date', async () => {
    render(<ManageDeliveries />)

    expect(await screen.findByText('Buyer Example')).toBeTruthy()
    expect(screen.getByText('₱1,250.00')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Expected delivery date'), {
      target: { value: '2026-12-04' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }))

    await waitFor(() => {
      expect(mocks.scheduleAdminDelivery).toHaveBeenCalledWith(
        'admin-token',
        81,
        { expectedDeliveryDate: '2026-12-04', deliveryNotes: null },
      )
    })
  })

  it('confirms delivery completion before changing progress', async () => {
    mocks.fetchAdminDeliveries.mockResolvedValue([{
      ...order,
      expectedDeliveryDate: '2026-12-04',
      deliveryStatus: 'OUT_FOR_DELIVERY',
    }])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<ManageDeliveries />)

    fireEvent.click(await screen.findByRole('button', { name: 'Mark Delivered' }))
    expect(window.confirm).toHaveBeenCalled()
    expect(mocks.updateAdminDeliveryStatus).not.toHaveBeenCalled()

    window.confirm.mockReturnValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mark Delivered' }))
    await waitFor(() => {
      expect(mocks.updateAdminDeliveryStatus).toHaveBeenCalledWith(
        'admin-token',
        81,
        'DELIVERED',
      )
    })
  })

  it('shows a retry state after loading fails', async () => {
    mocks.fetchAdminDeliveries
      .mockRejectedValueOnce(new Error('Delivery service unavailable'))
      .mockResolvedValueOnce([])
    render(<ManageDeliveries />)

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Delivery service unavailable',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('No approved orders need delivery scheduling or updates.')).toBeTruthy()
  })
})
