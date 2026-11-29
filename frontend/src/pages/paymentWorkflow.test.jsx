import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ManageOrders from './admin/ManageOrders.jsx'
import MyOrders from './buyer/MyOrders.jsx'
import PlaceOrder from './buyer/PlaceOrder.jsx'

const mocks = vi.hoisted(() => ({
  approveAdminOrder: vi.fn(),
  completeAdminOrder: vi.fn(),
  createOrder: vi.fn(),
  fetchAdminOrders: vi.fn(),
  fetchAvailableCrates: vi.fn(),
  fetchMyOrders: vi.fn(),
  fetchProducts: vi.fn(),
  markAdminOrderPaid: vi.fn(),
  rejectAdminOrder: vi.fn(),
}))

vi.mock('../auth/useAuth.js', () => ({
  useAuth: () => ({ token: 'test-token' }),
}))

vi.mock('../lib/orders.js', () => ({
  createOrder: mocks.createOrder,
  fetchMyOrders: mocks.fetchMyOrders,
}))

vi.mock('../lib/products.js', () => ({
  fetchAvailableCrates: mocks.fetchAvailableCrates,
  fetchProducts: mocks.fetchProducts,
}))

vi.mock('../lib/admin.js', () => ({
  approveAdminOrder: mocks.approveAdminOrder,
  completeAdminOrder: mocks.completeAdminOrder,
  fetchAdminOrders: mocks.fetchAdminOrders,
  markAdminOrderPaid: mocks.markAdminOrderPaid,
  rejectAdminOrder: mocks.rejectAdminOrder,
}))

const product = {
  id: 1,
  name: 'Lakatan',
  description: 'Fresh bananas',
  gradeName: 'Premium',
  pricePerKilogram: 50,
  unit: 'kg',
  minimumOrderQuantity: 1,
  availableStock: 1,
  isAvailable: true,
}

function renderCheckout() {
  render(
    <PlaceOrder
      products={[product]}
      loading={false}
      error=""
      onRetry={vi.fn()}
      token="test-token"
      user={{ name: 'Buyer', contactNumber: '09123456789', marketArea: 'Test address' }}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }))
  return screen.findByText('Your Cart')
}

function enterOrderDetails() {
  fireEvent.change(screen.getByLabelText('Customer name'), { target: { value: 'Buyer' } })
  fireEvent.change(screen.getByLabelText('Contact number'), { target: { value: '09123456789' } })
  fireEvent.change(screen.getByLabelText('Delivery address'), { target: { value: 'Test address' } })
}

function submitCheckout() {
  fireEvent.submit(screen.getByRole('button', { name: 'Place Order' }).closest('form'))
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset())
  mocks.fetchAvailableCrates.mockResolvedValue([
    { id: 10, productId: 1, weightKg: 12.5, status: 'AVAILABLE' },
  ])
  mocks.createOrder.mockResolvedValue({
    id: 50,
    paymentMethod: 'GCASH',
    paymentStatus: 'PENDING_VERIFICATION',
  })
  mocks.fetchMyOrders.mockResolvedValue([])
  mocks.fetchAdminOrders.mockResolvedValue([])
  mocks.markAdminOrderPaid.mockResolvedValue({})
})

afterEach(() => {
  cleanup()
})

describe('GCash checkout reference', () => {
  it('requires a reference for GCash and blocks an empty submission', async () => {
    await renderCheckout()

    const referenceInput = screen.getByLabelText('GCash Transaction Reference Number')
    expect(referenceInput.required).toBe(true)
    enterOrderDetails()
    submitCheckout()

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Enter your GCash transaction reference number before placing your order.',
    )

    fireEvent.change(referenceInput, { target: { value: '   ' } })
    submitCheckout()
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Enter your GCash transaction reference number before placing your order.',
    )
    expect(mocks.createOrder).not.toHaveBeenCalled()
  })

  it('trims and submits the entered reference with the GCash order', async () => {
    await renderCheckout()
    enterOrderDetails()
    fireEvent.change(screen.getByLabelText('GCash Transaction Reference Number'), {
      target: { value: '  1234567890123  ' },
    })
    submitCheckout()

    await waitFor(() => {
      expect(mocks.createOrder).toHaveBeenCalledWith(
        'test-token',
        expect.objectContaining({
          paymentMethod: 'GCASH',
          gcashReferenceNumber: '1234567890123',
        }),
      )
    })
    expect(mocks.createOrder.mock.calls[0][1]).not.toHaveProperty('paymentStatus')
  })

  it('hides the reference input for COD and sends no GCash reference', async () => {
    await renderCheckout()
    fireEvent.click(screen.getByRole('radio', { name: /Cash on Delivery/ }))

    expect(screen.queryByLabelText('GCash Transaction Reference Number')).toBeNull()
    enterOrderDetails()
    submitCheckout()

    await waitFor(() => expect(mocks.createOrder).toHaveBeenCalled())
    expect(mocks.createOrder.mock.calls[0][1]).not.toHaveProperty('gcashReferenceNumber')
  })
})

describe('order payment reference display', () => {
  it('shows delivery progress for scheduled orders and no fabricated delivery data for legacy orders', async () => {
    mocks.fetchMyOrders.mockResolvedValue([
      {
        id: 60,
        status: 'APPROVED',
        expectedDeliveryDate: '2026-12-04',
        deliveryStatus: 'PREPARING',
        deliveryNotes: 'Call on arrival.',
        items: [],
      },
      {
        id: 61,
        status: 'COMPLETED',
        expectedDeliveryDate: null,
        deliveryStatus: null,
        deliveryNotes: null,
        items: [],
      },
    ])
    render(<MyOrders />)

    expect(await screen.findByText('Delivery progress')).toBeTruthy()
    expect(screen.getByText('December 4, 2026')).toBeTruthy()
    expect(screen.getByText('Call on arrival.')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Delivery progress timeline' })).toBeTruthy()
    expect(screen.getByText('Delivery not yet scheduled.')).toBeTruthy()
  })

  it('shows a GCash reference in My Orders and omits the field for COD', async () => {
    mocks.fetchMyOrders.mockResolvedValue([
      {
        id: 51,
        status: 'PENDING',
        totalPrice: 100,
        paymentMethod: 'GCASH',
        paymentStatus: 'PENDING_VERIFICATION',
        gcashReferenceNumber: '1234567890123',
        items: [],
      },
      {
        id: 52,
        status: 'PENDING',
        totalPrice: 100,
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        gcashReferenceNumber: 'SHOULD_NOT_APPEAR',
        items: [],
      },
    ])
    render(<MyOrders />)

    expect(await screen.findByText('1234567890123')).toBeTruthy()
    expect(screen.getAllByText('GCash Reference Number:')).toHaveLength(1)
    expect(screen.queryByText('SHOULD_NOT_APPEAR')).toBeNull()
  })

  it('shows a missing-reference notice for legacy GCash orders', async () => {
    mocks.fetchMyOrders.mockResolvedValue([{
      id: 53,
      status: 'PENDING',
      totalPrice: 100,
      paymentMethod: 'GCASH',
      paymentStatus: 'PENDING_VERIFICATION',
      gcashReferenceNumber: null,
      items: [],
    }])
    render(<MyOrders />)

    expect(await screen.findByText('Not recorded (legacy order)')).toBeTruthy()
  })

  it('shows and copies a GCash reference in Manage Orders and includes it in confirmation', async () => {
    const reference = '1234567890123'
    mocks.fetchAdminOrders.mockResolvedValue([{
      id: 54,
      customerName: 'Buyer',
      contactNumber: '09123456789',
      deliveryAddress: 'Test address',
      orderDate: '2026-11-29T08:00:00+08:00',
      totalPrice: 100,
      status: 'PENDING',
      paymentMethod: 'GCASH',
      paymentStatus: 'PENDING_VERIFICATION',
      gcashReferenceNumber: reference,
      items: [],
    }])
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<ManageOrders />)

    expect(await screen.findByText(reference)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: `Copy GCash reference number ${reference}` }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(reference))
    expect((await screen.findByRole('status')).textContent).toContain('Reference copied.')

    fireEvent.click(screen.getByRole('button', { name: 'Mark Paid' }))
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('#54'))
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining(reference))
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('official GCash account'))
    await waitFor(() => expect(mocks.markAdminOrderPaid).toHaveBeenCalledWith('test-token', 54))
  })

  it('shows a clear missing-reference message for GCash orders in Manage Orders', async () => {
    mocks.fetchAdminOrders.mockResolvedValue([{
      id: 56,
      customerName: 'Legacy buyer',
      totalPrice: 100,
      status: 'PENDING',
      paymentMethod: 'GCASH',
      paymentStatus: 'PENDING_VERIFICATION',
      gcashReferenceNumber: null,
      items: [],
    }])
    render(<ManageOrders />)

    expect(await screen.findByText('No GCash reference number available.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Copy GCash reference number/ })).toBeNull()
  })

  it('does not show GCash reference details for COD in Manage Orders', async () => {
    mocks.fetchAdminOrders.mockResolvedValue([{
      id: 55,
      customerName: 'Buyer',
      totalPrice: 100,
      status: 'PENDING',
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      gcashReferenceNumber: 'SHOULD_NOT_APPEAR',
      items: [],
    }])
    render(<ManageOrders />)

    expect(await screen.findByText('Cash on Delivery')).toBeTruthy()
    expect(screen.queryByText('No GCash reference number available.')).toBeNull()
    expect(screen.queryByRole('button', { name: /Copy GCash reference number/ })).toBeNull()
    expect(screen.queryByText('SHOULD_NOT_APPEAR')).toBeNull()
  })
})
