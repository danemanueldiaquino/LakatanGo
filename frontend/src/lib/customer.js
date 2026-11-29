import { apiFetch } from './api.js'

export async function fetchCustomerDashboard(token) {
  const response = await apiFetch('/api/customer/dashboard', { token })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to view this dashboard.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to load your dashboard (HTTP ${response.status}). Please try again.`,
    )
  }

  let dashboard
  try {
    dashboard = await response.json()
  } catch {
    throw new Error('The server returned an invalid dashboard response.')
  }

  if (!dashboard || !Array.isArray(dashboard.recentOrders)) {
    throw new Error('The server returned an invalid dashboard response.')
  }

  return dashboard
}
