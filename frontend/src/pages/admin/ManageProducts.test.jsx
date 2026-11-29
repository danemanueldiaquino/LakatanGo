import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { useState } from 'react'
import ManageProducts from './ManageProducts.jsx'

const mocks = vi.hoisted(() => ({
  addAdminProductCrates: vi.fn(),
  createAdminProduct: vi.fn(),
  fetchAvailableCrateCount: vi.fn(),
  updateAdminProduct: vi.fn(),
  updateAdminProductAvailability: vi.fn(),
}))

vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => ({ token: 'test-token' }),
}))

vi.mock('../../lib/admin.js', () => ({
  addAdminProductCrates: mocks.addAdminProductCrates,
  createAdminProduct: mocks.createAdminProduct,
  fetchAvailableCrateCount: mocks.fetchAvailableCrateCount,
  updateAdminProduct: mocks.updateAdminProduct,
  updateAdminProductAvailability: mocks.updateAdminProductAvailability,
}))

const product = {
  id: 1,
  name: 'Lakatan Banana',
  description: 'Fresh bananas',
  gradeId: 1,
  gradeName: 'Premium',
  pricePerKilogram: 50,
  unit: 'kg',
  minimumOrderQuantity: 1,
  availableCrateCount: 3,
  isAvailable: true,
}

function ProductContextRoute({ products: initialProducts = [] }) {
  const [products, setProducts] = useState(initialProducts)
  return (
    <Outlet context={{
      products,
      setProducts,
      grades: [{ id: 1, name: 'Premium', isActive: true }],
      loading: false,
      error: '',
      retry: vi.fn(),
    }} />
  )
}

function renderManageProducts(products = []) {
  render(
    <MemoryRouter initialEntries={['/admin/products']}>
      <Routes>
        <Route element={<ProductContextRoute products={products} />}>
          <Route path="/admin/products" element={<ManageProducts />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset())
  mocks.createAdminProduct.mockResolvedValue({
    id: 2,
    name: 'Lakatan Banana',
    availableStock: 2,
  })
  mocks.fetchAvailableCrateCount.mockResolvedValue(2)
  mocks.addAdminProductCrates.mockResolvedValue(5)
})

afterEach(() => {
  cleanup()
})

describe('Manage Products crate inventory', () => {
  it('submits actual initial crate weights with a new product', async () => {
    renderManageProducts()
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }))

    fireEvent.change(screen.getByLabelText('Product name'), {
      target: { value: 'Lakatan Banana' },
    })
    fireEvent.change(screen.getByLabelText('Price per kilogram (₱)'), {
      target: { value: '50' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Crate' }))
    fireEvent.change(screen.getByLabelText('Crate 1 actual weight (kg)'), {
      target: { value: '21.50' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Crate' }))
    fireEvent.change(screen.getByLabelText('Crate 2 actual weight (kg)'), {
      target: { value: '23.25' },
    })
    fireEvent.submit(screen.getByLabelText('Product name').closest('form'))

    await waitFor(() => {
      expect(mocks.createAdminProduct).toHaveBeenCalledWith(
        'test-token',
        expect.objectContaining({
          name: 'Lakatan Banana',
          initialCrateWeightsKg: [21.5, 23.25],
        }),
      )
    })
    expect(mocks.fetchAvailableCrateCount).toHaveBeenCalledWith('test-token', 2)
  })

  it('adds multiple crates and displays the returned available stock count', async () => {
    renderManageProducts([product])
    fireEvent.click(screen.getByRole('button', { name: 'Manage Stock' }))

    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText('Product:')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Crate 1 actual weight (kg)'), {
      target: { value: '22.50' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Crate' }))
    fireEvent.change(screen.getByLabelText('Crate 2 actual weight (kg)'), {
      target: { value: '23.75' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Stock' }))

    await waitFor(() => {
      expect(mocks.addAdminProductCrates).toHaveBeenCalledWith(
        'test-token',
        1,
        [22.5, 23.75],
      )
    })
    expect(await screen.findByText('5')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('Available stock: 5.')
  })
})
