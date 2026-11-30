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

async function readProfileResponse(response) {
  const body = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to update this profile.')
    }
    throw new Error(
      body?.message || `Unable to save your profile (HTTP ${response.status}). Please try again.`,
    )
  }

  if (!body) {
    throw new Error('The server returned an invalid profile response.')
  }

  return body
}

export async function fetchCustomerProfile(token) {
  const response = await apiFetch('/api/profile', { token })
  const profile = await readProfileResponse(response)

  if (
    profile.id == null
    || typeof profile.name !== 'string'
    || typeof profile.email !== 'string'
  ) {
    throw new Error('The server returned an invalid profile response.')
  }

  return profile
}

export async function updateCustomerProfile(token, changes) {
  const response = await apiFetch('/api/profile', {
    token,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
  const result = await readProfileResponse(response)

  if (
    !result.profile
    || result.profile.id == null
    || typeof result.profile.name !== 'string'
    || typeof result.profile.email !== 'string'
  ) {
    throw new Error('The server returned an invalid profile response.')
  }

  return result
}
