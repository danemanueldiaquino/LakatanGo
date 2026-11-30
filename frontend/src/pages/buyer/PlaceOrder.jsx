import { useEffect, useMemo, useState } from 'react'
import { createOrder } from '../../lib/orders.js'
import { CUSTOMER_NOTIFICATIONS_REFRESH_EVENT } from '../../lib/notifications.js'
import { fetchAvailableCrates, fetchProducts } from '../../lib/products.js'

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function Card({ children, className = '' }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>
}

function GcashQrCode() {
  const [unavailable, setUnavailable] = useState(false)

  return (
    <div className="flex min-h-40 w-full items-center justify-center rounded-lg border border-line bg-white p-4">
      {unavailable ? (
        <p className="max-w-sm text-center text-sm text-mute">
          The official GCash QR code is not available yet. Add{' '}
          <code className="rounded bg-surface px-1">public/images/payment/gcash-qr.png</code>
          {' '}to the frontend before sending payment. Do not send money to a placeholder.
        </p>
      ) : (
        <img
          src="/images/payment/gcash-qr.jpg"
          alt="Official LakatanGo GCash QR code"
          decoding="async"
          className="h-auto w-72 max-w-full object-contain"
          style={{ imageRendering: 'pixelated' }}
          onError={() => setUnavailable(true)}
        />
      )}
    </div>
  )
}

function ProductCard({
  product,
  quantity,
  onQuantityChange,
  onAddToCart,
  adding,
  busy,
  alreadyInCart,
}) {
  const grade = product.gradeName
    || product.gradeCode
    || (product.gradeId != null ? `Grade ID ${product.gradeId}` : 'Grade not assigned')
  const minimumOrderQuantity = product.minimumOrderQuantity ?? 1
  const remainingStock = Number.isInteger(product.availableStock)
    ? Math.max(0, product.availableStock - alreadyInCart)
    : undefined

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{product.name}</h2>
          <p className="mt-1 text-sm text-mute">{product.description || 'Description not provided.'}</p>
        </div>
        <span className="shrink-0 rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-semibold text-leaf-deep">
          Available
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-mute">Product ID</dt>
          <dd className="mt-0.5 font-medium">{product.id}</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Grade</dt>
          <dd className="mt-0.5 font-medium">
            {grade}
            {product.gradeCode && product.gradeName && ` (${product.gradeCode})`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Price per kilogram</dt>
          <dd className="mt-0.5 font-display text-lg font-bold">
            {product.pricePerKilogram == null
              ? 'Price unavailable'
              : `${formatPeso(product.pricePerKilogram)}/kg`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Unit</dt>
          <dd className="mt-0.5 font-medium">{product.unit || 'Unit not specified'}</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Minimum order</dt>
          <dd className="mt-0.5 font-medium">{minimumOrderQuantity} crates</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Available stock</dt>
          <dd className="mt-0.5 font-medium">
            {product.availableStock ?? 'Stock count unavailable'}
            {product.availableStock != null && ' crates'}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-mute">Availability</dt>
          <dd className="mt-0.5 font-medium">
            {product.isAvailable ? 'Available' : 'Unavailable'}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex items-end gap-3 border-t border-line pt-4">
        <div className="w-28 shrink-0">
          <label htmlFor={`crate-quantity-${product.id}`} className="mb-1.5 block text-xs font-medium text-mute">
            Crates
          </label>
          <input
            id={`crate-quantity-${product.id}`}
            type="number"
            min="1"
            max={remainingStock}
            step="1"
            value={quantity}
            onChange={(event) => onQuantityChange(event.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
            aria-label={`Crates of ${product.name} to add`}
          />
        </div>
        <button
          type="button"
          onClick={() => onAddToCart(product)}
          disabled={busy || remainingStock === 0 || !product.isAvailable}
          className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf disabled:cursor-not-allowed disabled:opacity-60"
        >
          {adding ? 'Checking availability...' : 'Add to Cart'}
        </button>
      </div>
      <p className="mt-2 text-xs text-mute">
        Minimum order: {minimumOrderQuantity} {minimumOrderQuantity === 1 ? 'crate' : 'crates'}
        {remainingStock != null && ` · ${remainingStock} available to add`}
      </p>
    </Card>
  )
}

export default function PlaceOrder({
  products,
  loading,
  error,
  onRetry,
  token,
  user,
}) {
  const [searchValue, setSearchValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedGradeId, setSelectedGradeId] = useState('all')
  const [filterResult, setFilterResult] = useState({ key: '', products: [], error: '' })
  const [retryCount, setRetryCount] = useState(0)
  const [quantities, setQuantities] = useState({})
  const [cart, setCart] = useState([])
  const [addingProductId, setAddingProductId] = useState(null)
  const [cartError, setCartError] = useState('')
  const [cartNotice, setCartNotice] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [createdOrder, setCreatedOrder] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('GCASH')

  const grades = useMemo(() => {
    const uniqueGrades = new Map()
    products.forEach((product) => {
      if (product.gradeId != null) {
        uniqueGrades.set(String(product.gradeId), {
          id: String(product.gradeId),
          label: product.gradeName || product.gradeCode || `Grade ID ${product.gradeId}`,
        })
      }
    })
    return [...uniqueGrades.values()].sort((first, second) =>
      first.label.localeCompare(second.label),
    )
  }, [products])

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchValue), 300)
    return () => clearTimeout(timeout)
  }, [searchValue])

  useEffect(() => {
    const searchTerm = debouncedSearch.trim()
    if (!searchTerm && selectedGradeId === 'all') return undefined

    const controller = new AbortController()
    let active = true
    const requestKey = `${searchTerm}\u0000${selectedGradeId}\u0000${retryCount}`

    const path = searchTerm
      ? `/api/products/search?${new URLSearchParams({ name: searchTerm })}`
      : `/api/products/grades/${encodeURIComponent(selectedGradeId)}`

    fetchProducts(path, token, { signal: controller.signal })
      .then((results) => {
        if (!active) return
        const matchingProducts = searchTerm && selectedGradeId !== 'all'
          ? results.filter((product) => String(product.gradeId) === selectedGradeId)
          : results
        setFilterResult({ key: requestKey, products: matchingProducts, error: '' })
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') {
          setFilterResult({
            key: requestKey,
            products: [],
            error: requestError.message || 'Unable to filter products.',
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [debouncedSearch, selectedGradeId, token, retryCount])

  const isDefaultCatalog = !debouncedSearch.trim() && selectedGradeId === 'all'
  const requestKey = `${debouncedSearch.trim()}\u0000${selectedGradeId}\u0000${retryCount}`
  const filterIsCurrent = filterResult.key === requestKey
  const visibleProducts = isDefaultCatalog
    ? products
    : filterIsCurrent
      ? filterResult.products
      : []
  const currentLoading = isDefaultCatalog ? loading : !filterIsCurrent
  const currentError = isDefaultCatalog ? error : filterIsCurrent ? filterResult.error : ''

  const cartGroups = useMemo(() => {
    const groups = new Map()
    cart.forEach((item) => {
      const key = String(item.product.id)
      if (!groups.has(key)) {
        groups.set(key, { product: item.product, crates: [] })
      }
      groups.get(key).crates.push(item)
    })
    return [...groups.values()]
  }, [cart])

  const cartTotal = cart.reduce((total, item) => {
    if (item.product.pricePerKilogram == null || item.weightKg == null) return null
    if (total == null) return null
    return total + Number(item.product.pricePerKilogram) * Number(item.weightKg)
  }, 0)

  function retryCurrentRequest() {
    if (isDefaultCatalog) {
      onRetry()
    } else {
      setRetryCount((count) => count + 1)
    }
  }

  async function addToCart(product) {
    const quantity = Number(quantities[product.id] ?? product.minimumOrderQuantity ?? 1)
    if (!Number.isInteger(quantity) || quantity < 1) {
      setCartError('Enter a whole number of crates greater than zero.')
      return
    }

    setAddingProductId(product.id)
    setCartError('')
    setCartNotice('')
    setCheckoutError('')
    setCreatedOrder(null)

    try {
      const availableCrates = await fetchAvailableCrates(product.id, token)
      const alreadySelected = new Set(
        cart
          .filter((item) => String(item.product.id) === String(product.id))
          .map((item) => String(item.id)),
      )
      const cratesToAdd = availableCrates
        .filter((crate) => !alreadySelected.has(String(crate.id)))
        .slice(0, quantity)

      if (cratesToAdd.length < quantity) {
        throw new Error(
          `Only ${cratesToAdd.length} unselected available ${
            cratesToAdd.length === 1 ? 'crate is' : 'crates are'
          } left for ${product.name}.`,
        )
      }

      setCart((currentCart) => [
        ...currentCart,
        ...cratesToAdd.map((crate) => ({
          ...crate,
          product,
          weightKg: crate.weightKg,
        })),
      ])
      setCartNotice(`${quantity} ${quantity === 1 ? 'crate' : 'crates'} of ${product.name} added to cart.`)
    } catch (requestError) {
      setCartError(requestError.message || 'Unable to add these crates to the cart.')
    } finally {
      setAddingProductId(null)
    }
  }

  function removeFromCart(crateId) {
    setCart((currentCart) => currentCart.filter((item) => String(item.id) !== String(crateId)))
    setCartNotice('')
    setCheckoutError('')
  }

  async function submitOrder(event) {
    event.preventDefault()
    if (!['GCASH', 'COD'].includes(paymentMethod)) {
      setCheckoutError('Select a valid payment method before placing your order.')
      return
    }

    const form = event.currentTarget
    const formData = new FormData(form)
    const rawReferenceNumber = formData.get('gcashReferenceNumber')
    const gcashReferenceNumber = typeof rawReferenceNumber === 'string'
      ? rawReferenceNumber.trim()
      : ''
    if (paymentMethod === 'GCASH' && !gcashReferenceNumber) {
      setCheckoutError('Enter your GCash transaction reference number before placing your order.')
      return
    }

    setSubmittingOrder(true)
    setCheckoutError('')

    try {
      const order = await createOrder(token, {
        customerName: formData.get('customerName'),
        contactNumber: formData.get('contactNumber'),
        deliveryAddress: formData.get('deliveryAddress'),
        crateIds: cart.map((crate) => crate.id),
        paymentMethod,
        ...(paymentMethod === 'GCASH' ? { gcashReferenceNumber } : {}),
      })
      setCreatedOrder(order)
      window.dispatchEvent(new Event(CUSTOMER_NOTIFICATIONS_REFRESH_EVENT))
      setCart([])
      form.reset()
    } catch (requestError) {
      setCheckoutError(requestError.message || 'Unable to place this order.')
    } finally {
      setSubmittingOrder(false)
    }
  }

  const minimumOrderIssues = cartGroups.filter(({ product, crates }) =>
    crates.length < (product.minimumOrderQuantity ?? 1),
  )

  let emptyMessage = 'No products are currently available.'
  if (debouncedSearch.trim() && selectedGradeId !== 'all') {
    emptyMessage = 'No products match this search and grade.'
  } else if (debouncedSearch.trim()) {
    emptyMessage = 'No products match your search.'
  } else if (selectedGradeId !== 'all') {
    emptyMessage = 'No available products match this grade.'
  }

  return (
    <div className="space-y-5">
      <Card className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.6fr)] sm:items-end">
        <div>
          <label htmlFor="product-search" className="mb-1.5 block text-sm font-medium">
            Search products
          </label>
          <input
            id="product-search"
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search by product name"
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
          />
        </div>
        <div>
          <label htmlFor="product-grade" className="mb-1.5 block text-sm font-medium">
            Filter by grade
          </label>
          <select
            id="product-grade"
            value={selectedGradeId}
            onChange={(event) => setSelectedGradeId(event.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="all">All grades</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>{grade.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {currentLoading && (
        <p role="status" className="rounded-xl border border-line bg-white p-8 text-center text-sm text-mute">
          Loading available products...
        </p>
      )}
      {!currentLoading && currentError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p role="alert">{currentError}</p>
          <button type="button" onClick={retryCurrentRequest} className="mt-3 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {!currentLoading && !currentError && visibleProducts.length > 0 && (
        <>
          <p className="text-sm text-mute">
            {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={quantities[product.id] ?? product.minimumOrderQuantity ?? 1}
                onQuantityChange={(value) => setQuantities((current) => ({
                  ...current,
                  [product.id]: value,
                }))}
                onAddToCart={addToCart}
                adding={String(addingProductId) === String(product.id)}
                busy={addingProductId != null}
                alreadyInCart={cart.filter(
                  (item) => String(item.product.id) === String(product.id),
                ).length}
              />
            ))}
          </div>
        </>
      )}
      {!currentLoading && !currentError && visibleProducts.length === 0 && (
        <p className="rounded-xl border border-line bg-white p-8 text-center text-sm text-mute">
          {emptyMessage}
        </p>
      )}

      {cartError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {cartError}
        </p>
      )}
      {cartNotice && (
        <p role="status" className="rounded-lg border border-leaf/20 bg-leaf-soft p-4 text-sm text-leaf-deep">
          {cartNotice}
        </p>
      )}
      {createdOrder != null && (
        <div role="status" className="rounded-lg border border-leaf/20 bg-leaf-soft p-4 text-sm text-leaf-deep">
          <span className="block font-semibold">Order #{createdOrder.id} was placed successfully.</span>
          {createdOrder.paymentMethod === 'GCASH' ? (
            <>
              <span className="mt-1 block">
                Scan the official QR code below using GCash. Your payment remains awaiting verification
                until an administrator confirms receipt; check My Orders for updates.
              </span>
              <span className="mx-auto mt-4 block max-w-sm">
                <GcashQrCode />
              </span>
            </>
          ) : (
            <span className="mt-1 block">
              No online payment is needed. Pay cash when your order is delivered; an administrator will
              mark it paid after receiving the cash. Check My Orders for updates.
            </span>
          )}
        </div>
      )}

      {cart.length > 0 && (
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">Your Cart</h2>
              <p className="mt-1 text-sm text-mute">
                {cart.length} {cart.length === 1 ? 'crate' : 'crates'} selected from available inventory
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-mute">Estimated total</p>
              <p className="font-display text-xl font-bold">
                {cartTotal == null ? 'Price unavailable' : formatPeso(cartTotal)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {cartGroups.map(({ product, crates }) => (
              <section key={product.id} className="rounded-lg border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{product.name}</h3>
                    <p className="mt-1 text-xs text-mute">
                      {crates.length} {crates.length === 1 ? 'crate' : 'crates'}
                      {crates.length < (product.minimumOrderQuantity ?? 1)
                        && ` · minimum order is ${product.minimumOrderQuantity ?? 1}`}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">
                    {crates.reduce((subtotal, crate) => (
                      product.pricePerKilogram == null || crate.weightKg == null
                        ? null
                        : subtotal == null
                          ? null
                          : subtotal + Number(product.pricePerKilogram) * Number(crate.weightKg)
                    ), 0) == null
                      ? 'Price unavailable'
                      : formatPeso(crates.reduce(
                        (subtotal, crate) => subtotal
                          + Number(product.pricePerKilogram) * Number(crate.weightKg),
                        0,
                      ))}
                  </p>
                </div>
                <ul className="mt-3 divide-y divide-line">
                  {crates.map((crate) => (
                    <li key={crate.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span>
                        Crate #{crate.id} · {crate.weightKg} kg
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(crate.id)}
                        className="font-semibold text-red-700 hover:underline"
                        aria-label={`Remove crate ${crate.id} of ${product.name}`}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {checkoutError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {checkoutError}
            </p>
          )}
          {minimumOrderIssues.length > 0 && (
            <p className="rounded-lg border border-gold/40 bg-gold-soft/60 p-3 text-sm text-ink">
              Add enough crates to meet the minimum order for each product before checkout.
            </p>
          )}

          <form onSubmit={submitOrder} className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <fieldset className="space-y-3 sm:col-span-2">
              <legend className="mb-1.5 text-sm font-medium">Payment method</legend>
              <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                paymentMethod === 'GCASH' ? 'border-gold bg-gold-soft/40' : 'border-line'
              }`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="GCASH"
                  required
                  checked={paymentMethod === 'GCASH'}
                  onChange={() => setPaymentMethod('GCASH')}
                  className="mt-1 accent-gold"
                />
                <span>
                  <span className="block font-semibold">GCash — Scan to Pay</span>
                  <span className="mt-1 block text-sm text-mute">
                    After placing your order, scan the official QR using GCash. Payment stays awaiting
                    verification until an administrator confirms receipt.
                  </span>
                </span>
              </label>
              {paymentMethod === 'GCASH' && (
                <div className="space-y-2 rounded-lg border border-line bg-surface p-4">
                  <p className="text-sm font-semibold">Scan this QR code with GCash</p>
                  <GcashQrCode />
                  <p className="text-xs text-mute">
                    An administrator must verify the payment before the order is marked as paid.
                  </p>
                  <div className="pt-2">
                    <label htmlFor="gcash-reference-number" className="mb-1.5 block text-sm font-medium">
                      GCash Transaction Reference Number
                    </label>
                    <input
                      id="gcash-reference-number"
                      name="gcashReferenceNumber"
                      type="text"
                      autoComplete="off"
                      maxLength={100}
                      required
                      aria-describedby="gcash-reference-help"
                      onInvalid={() => setCheckoutError(
                        'Enter your GCash transaction reference number before placing your order.',
                      )}
                      onChange={() => {
                        if (checkoutError) setCheckoutError('')
                      }}
                      className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
                    />
                    <p id="gcash-reference-help" className="mt-1 text-xs text-mute">
                      Find this number on your GCash transaction receipt. An administrator will verify
                      the payment in the official GCash account; submitting a reference does not confirm payment.
                    </p>
                  </div>
                </div>
              )}
              <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                paymentMethod === 'COD' ? 'border-gold bg-gold-soft/40' : 'border-line'
              }`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-gold"
                />
                <span>
                  <span className="block font-semibold">Cash on Delivery</span>
                  <span className="mt-1 block text-sm text-mute">
                    No online payment is needed. Pay cash when your order is delivered; an administrator
                    marks it paid only after receiving the cash.
                  </span>
                </span>
              </label>
            </fieldset>
            <div>
              <label htmlFor="order-customer-name" className="mb-1.5 block text-sm font-medium">
                Customer name
              </label>
              <input
                id="order-customer-name"
                name="customerName"
                type="text"
                autoComplete="name"
                defaultValue={user?.name || ''}
                required
                className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            <div>
              <label htmlFor="order-contact-number" className="mb-1.5 block text-sm font-medium">
                Contact number
              </label>
              <input
                id="order-contact-number"
                name="contactNumber"
                type="tel"
                autoComplete="tel"
                defaultValue={user?.contactNumber || ''}
                required
                className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="order-delivery-address" className="mb-1.5 block text-sm font-medium">
                Delivery address
              </label>
              <textarea
                id="order-delivery-address"
                name="deliveryAddress"
                autoComplete="street-address"
                defaultValue={user?.marketArea || ''}
                required
                rows="2"
                className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            <button
              type="submit"
              disabled={submittingOrder || minimumOrderIssues.length > 0}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-leaf px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-leaf-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
            >
              {submittingOrder ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </Card>
      )}
    </div>
  )
}
