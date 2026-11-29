import { apiFetch } from './api.js'

async function adminRequest(path, token, options = {}, action = 'complete this request') {
  const response = await apiFetch(path, { ...options, token })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to manage the admin dashboard.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to ${action} (HTTP ${response.status}). Please try again.`,
    )
  }

  if (response.status === 204) return null

  try {
    return await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }
}

function jsonOptions(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

export async function fetchAdminProducts(token) {
  const products = await adminRequest(
    '/api/admin/products',
    token,
    {},
    'load products',
  )

  if (!Array.isArray(products)) {
    throw new Error('The server returned an invalid product list.')
  }

  return products
}

export async function fetchAdminOrders(token) {
  const orders = await adminRequest(
    '/api/admin/orders',
    token,
    {},
    'load orders',
  )

  if (!Array.isArray(orders)) {
    throw new Error('The server returned an invalid order list.')
  }

  return orders
}

export async function fetchAdminDeliveries(token) {
  const orders = await adminRequest(
    '/api/admin/deliveries',
    token,
    {},
    'load deliveries',
  )

  if (!Array.isArray(orders)) {
    throw new Error('The server returned an invalid delivery list.')
  }

  return orders
}

export async function fetchAdminDashboard(token, period = 'daily') {
  const dashboard = await adminRequest(
    `/api/admin/dashboard?period=${encodeURIComponent(period)}`,
    token,
    {},
    'load dashboard data',
  )

  if (
    !dashboard
    || !dashboard.statistics
    || !dashboard.payments
    || !dashboard.inventory
    || !dashboard.deliveries
    || !Array.isArray(dashboard.sales)
    || !Array.isArray(dashboard.recentOrders)
  ) {
    throw new Error('The server returned invalid dashboard data.')
  }

  const numericFields = [
    dashboard.statistics.totalProducts,
    dashboard.statistics.totalAvailableCrates,
    dashboard.statistics.pendingOrders,
    dashboard.statistics.approvedOrders,
    dashboard.statistics.completedOrders,
    dashboard.statistics.totalSales,
    dashboard.payments.gcashPendingVerification,
    dashboard.payments.codUnpaid,
    dashboard.payments.paidOrders,
    dashboard.payments.legacyUnrecorded,
    dashboard.inventory.availableCrates,
    dashboard.inventory.reservedCrates,
    dashboard.inventory.soldCrates,
    dashboard.inventory.productsWithNoAvailableCrates,
    dashboard.deliveries.scheduledToday,
    dashboard.deliveries.preparing,
    dashboard.deliveries.outForDelivery,
    dashboard.deliveries.completed,
  ]
  if (
    numericFields.some((value) => value == null || value === '' || !Number.isFinite(Number(value)))
    || dashboard.sales.some((bucket) => (
      typeof bucket.date !== 'string'
      || bucket.total == null
      || !Number.isFinite(Number(bucket.total))
    ))
  ) {
    throw new Error('The server returned invalid dashboard totals.')
  }

  return dashboard
}

export function scheduleAdminDelivery(token, orderId, delivery) {
  return adminRequest(
    `/api/admin/orders/${orderId}/delivery`,
    token,
    jsonOptions('POST', delivery),
    'schedule the delivery',
  )
}

export function updateAdminDeliveryDate(token, orderId, expectedDeliveryDate) {
  return adminRequest(
    `/api/admin/orders/${orderId}/delivery/date`,
    token,
    jsonOptions('PATCH', { expectedDeliveryDate }),
    'update the delivery date',
  )
}

export function updateAdminDeliveryNotes(token, orderId, deliveryNotes) {
  return adminRequest(
    `/api/admin/orders/${orderId}/delivery/notes`,
    token,
    jsonOptions('PATCH', { deliveryNotes }),
    'update delivery notes',
  )
}

export function updateAdminDeliveryStatus(token, orderId, deliveryStatus) {
  return adminRequest(
    `/api/admin/orders/${orderId}/delivery/status`,
    token,
    jsonOptions('PATCH', { deliveryStatus }),
    'update delivery progress',
  )
}

export function approveAdminOrder(token, orderId) {
  return adminRequest(
    `/api/admin/orders/${orderId}/approve`,
    token,
    { method: 'PATCH' },
    'approve the order',
  )
}

export function rejectAdminOrder(token, orderId) {
  return adminRequest(
    `/api/admin/orders/${orderId}/reject`,
    token,
    { method: 'PATCH' },
    'reject the order',
  )
}

export function completeAdminOrder(token, orderId) {
  return adminRequest(
    `/api/admin/orders/${orderId}/complete`,
    token,
    { method: 'PATCH' },
    'complete the order',
  )
}

export function markAdminOrderPaid(token, orderId) {
  return adminRequest(
    `/api/admin/orders/${orderId}/payment/paid`,
    token,
    { method: 'PATCH' },
    'mark the order payment as paid',
  )
}

export async function fetchProductGrades(token) {
  const grades = await adminRequest(
    '/api/admin/product-grades',
    token,
    {},
    'load product grades',
  )

  if (!Array.isArray(grades)) {
    throw new Error('The server returned an invalid product grade list.')
  }

  return grades
}

export async function fetchAvailableCrateCount(token, productId) {
  const count = await adminRequest(
    `/api/admin/products/${productId}/crates/count`,
    token,
    {},
    'load available crate stock',
  )

  if (!Number.isInteger(count) || count < 0) {
    throw new Error('The server returned an invalid available crate count.')
  }

  return count
}

export function createAdminProduct(token, product) {
  return adminRequest(
    '/api/admin/products',
    token,
    jsonOptions('POST', product),
    'create the product',
  )
}

export async function addAdminProductCrates(token, productId, weightsKg) {
  const availableCount = await adminRequest(
    `/api/admin/products/${productId}/crates/batch`,
    token,
    jsonOptions('POST', { weightsKg }),
    'add crates to product stock',
  )

  if (!Number.isInteger(availableCount) || availableCount < 0) {
    throw new Error('The server returned an invalid available crate count.')
  }

  return availableCount
}

export function updateAdminProduct(token, productId, product) {
  return adminRequest(
    `/api/admin/products/${productId}`,
    token,
    jsonOptions('PUT', product),
    'save product changes',
  )
}

export function updateAdminProductAvailability(token, productId, isAvailable) {
  return adminRequest(
    `/api/admin/products/${productId}/availability`,
    token,
    jsonOptions('PATCH', { isAvailable }),
    'update product availability',
  )
}
