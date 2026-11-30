import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CustomerNotificationCenter from './CustomerNotificationCenter.jsx'
import {
  CUSTOMER_NOTIFICATIONS_REFRESH_EVENT,
  fetchCustomerNotifications,
  fetchUnreadNotificationCount,
  markAllCustomerNotificationsRead,
  markCustomerNotificationRead,
} from '../../lib/notifications.js'

vi.mock('../../lib/notifications.js', () => ({
  CUSTOMER_NOTIFICATIONS_REFRESH_EVENT: 'customer-notifications-refresh',
  fetchCustomerNotifications: vi.fn(),
  fetchUnreadNotificationCount: vi.fn(),
  markAllCustomerNotificationsRead: vi.fn(),
  markCustomerNotificationRead: vi.fn(),
}))

const notifications = [
  {
    id: 8,
    title: 'Order approved',
    message: 'Your order #24 has been approved.',
    notificationType: 'ORDER_APPROVED',
    relatedOrderId: 24,
    isRead: false,
    createdAt: '2026-11-30T08:00:00Z',
  },
]

function renderCenter(onOrderNavigate = vi.fn()) {
  return {
    onOrderNavigate,
    ...render(
      <CustomerNotificationCenter
        Icon={({ name }) => <span aria-hidden="true">{name}</span>}
        token="customer-token"
        section="dashboard"
        pathname="/buyer/dashboard"
        onOrderNavigate={onOrderNavigate}
      />,
    ),
  }
}

beforeEach(() => {
  fetchCustomerNotifications.mockResolvedValue(notifications)
  fetchUnreadNotificationCount.mockResolvedValue(1)
  markAllCustomerNotificationsRead.mockResolvedValue(null)
  markCustomerNotificationRead.mockResolvedValue({ ...notifications[0], isRead: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('customer notification center', () => {
  it('opens the panel, displays notifications and unread count, then marks one read', async () => {
    renderCenter()
    const bell = screen.getByRole('button', { name: /notifications/i })
    await waitFor(() => expect(bell.textContent).toContain('1'))

    fireEvent.click(bell)
    expect(await screen.findByRole('dialog', { name: 'Notifications' })).toBeTruthy()
    expect(await screen.findByText('Your order #24 has been approved.')).toBeTruthy()
    expect(screen.getByText('check')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }))
    await waitFor(() => expect(markCustomerNotificationRead).toHaveBeenCalledWith('customer-token', 8))
    await waitFor(() => expect(screen.queryByLabelText('1 unread notifications')).toBeNull())
  })

  it('marks a notification read and navigates to its associated order', async () => {
    const onOrderNavigate = vi.fn()
    renderCenter(onOrderNavigate)
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

    fireEvent.click(await screen.findByRole('button', { name: /order approved/i }))
    await waitFor(() => expect(markCustomerNotificationRead).toHaveBeenCalledWith('customer-token', 8))
    expect(onOrderNavigate).toHaveBeenCalledWith(24)
  })

  it('supports mark-all-read and closing with Escape', async () => {
    renderCenter()
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))

    fireEvent.click(await screen.findByRole('button', { name: 'Mark all read' }))
    await waitFor(() => expect(markAllCustomerNotificationsRead).toHaveBeenCalledWith('customer-token'))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull())

    fireEvent.mouseDown(document.body)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
    await screen.findByRole('dialog', { name: 'Notifications' })
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull())
  })

  it('refreshes after a customer action', async () => {
    renderCenter()
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
    await screen.findByText('Your order #24 has been approved.')
    const requestCount = fetchCustomerNotifications.mock.calls.length

    window.dispatchEvent(new Event(CUSTOMER_NOTIFICATIONS_REFRESH_EVENT))

    await waitFor(() => {
      expect(fetchCustomerNotifications).toHaveBeenCalledTimes(requestCount + 1)
    })
  })

  it('shows empty and retry states', async () => {
    fetchCustomerNotifications.mockResolvedValueOnce([])
    renderCenter()
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
    expect(await screen.findByText(/no notifications yet/i)).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })
    fetchCustomerNotifications.mockRejectedValueOnce(new Error('Could not load notifications'))
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }))
    expect(await screen.findByText('Could not load notifications')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Your order #24 has been approved.')).toBeTruthy()
  })
})
