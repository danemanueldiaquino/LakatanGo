import { apiFetch } from './api.js'

export const CUSTOMER_NOTIFICATIONS_REFRESH_EVENT = 'customer-notifications-refresh'

async function readResponse(response, fallback) {
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to view these notifications.')
    }
    const body = await response.json().catch(() => null)
    throw new Error(body?.message || `${fallback} (HTTP ${response.status}). Please try again.`)
  }
  if (response.status === 204) return null
  try {
    return await response.json()
  } catch {
    throw new Error('The server returned an invalid notification response.')
  }
}

export async function fetchCustomerNotifications(token) {
  const notifications = await readResponse(
    await apiFetch('/api/customer/notifications', { token }),
    'Unable to load notifications',
  )
  if (!Array.isArray(notifications)) {
    throw new Error('The server returned an invalid notification list.')
  }
  return notifications
}

export async function fetchUnreadNotificationCount(token) {
  const result = await readResponse(
    await apiFetch('/api/customer/notifications/unread-count', { token }),
    'Unable to load unread notifications',
  )
  if (!result || !Number.isInteger(result.unreadCount) || result.unreadCount < 0) {
    throw new Error('The server returned an invalid unread notification count.')
  }
  return result.unreadCount
}

export async function markCustomerNotificationRead(token, notificationId) {
  return readResponse(
    await apiFetch(`/api/customer/notifications/${encodeURIComponent(notificationId)}/read`, {
      token,
      method: 'PATCH',
    }),
    'Unable to mark notification as read',
  )
}

export async function markAllCustomerNotificationsRead(token) {
  return readResponse(
    await apiFetch('/api/customer/notifications/read-all', {
      token,
      method: 'PATCH',
    }),
    'Unable to mark notifications as read',
  )
}
