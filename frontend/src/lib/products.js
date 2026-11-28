import { apiFetch } from './api.js'

export async function fetchProducts(path, token, options = {}) {
  const response = await apiFetch(path, { ...options, token })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to view the product catalog.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to load products (HTTP ${response.status}). Please try again.`,
    )
  }

  const products = await response.json()
  if (!Array.isArray(products)) {
    throw new Error('The server returned an invalid product catalog response.')
  }

  return products.filter((product) => product?.isAvailable === true)
}

export async function fetchAvailableCrates(productId, token) {
  const response = await apiFetch(
    `/api/products/${encodeURIComponent(productId)}/crates/available`,
    { token },
  )

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired or is invalid. Sign out and sign in again.')
    }
    if (response.status === 403) {
      throw new Error('You are not authorized to select product crates.')
    }

    const body = await response.json().catch(() => null)
    throw new Error(
      body?.message || `Unable to load available crates (HTTP ${response.status}). Please try again.`,
    )
  }

  const crates = await response.json()
  if (!Array.isArray(crates)) {
    throw new Error('The server returned an invalid available crate response.')
  }

  return crates.filter(
    (crate) => String(crate?.productId) === String(productId) && crate?.status === 'AVAILABLE',
  )
}
