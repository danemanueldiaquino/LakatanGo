import { apiFetch } from './api.js'

export async function fetchMyOrders(token) {
  const response = await apiFetch('/api/orders/my', { token })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to view these orders.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to load your orders (HTTP ${response.status}). Please try again.`,
    )
  }

  let orders
  try {
    orders = await response.json()
  } catch {
    throw new Error('The server returned an invalid order response.')
  }

  if (!Array.isArray(orders)) {
    throw new Error('The server returned an invalid order list.')
  }

  return orders
}

export async function createOrder(token, order) {
  const response = await apiFetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(order),
    token,
  })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to place this order.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to place order (HTTP ${response.status}). Please try again.`,
    )
  }

  const createdOrder = await response.json()
  if (!createdOrder || createdOrder.id == null) {
    throw new Error('The server returned an invalid order response.')
  }

  return createdOrder
}
