import { useMemo, useState } from 'react'
import { Icon } from '../../components/customer/CustomerWorkspace.jsx'
import { GradeBadge } from '../../components/customer/OrderBadges.jsx'
import {
  calculateOrderTotals,
  MOCK_CRATE_WEIGHT_KG,
  MOCK_FARM_STOCK,
  MOCK_LOGISTICS_FEE_PER_CRATE,
} from '../../data/customerWorkspaceMockData.js'

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH')}`
}

function Card({ children, className = '' }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>
}

function Input({ className = '', ...props }) {
  return (
    <input
      className={`w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold ${className}`}
      {...props}
    />
  )
}

function QuantitySelector({ value, onDecrement, onIncrement, label }) {
  return (
    <div className="flex items-center rounded-lg border border-line">
      <button
        type="button"
        aria-label={`Decrease ${label} quantity`}
        onClick={onDecrement}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-l-lg hover:bg-surface"
      >
        <span aria-hidden="true">−</span>
      </button>
      <span aria-live="polite" className="w-10 text-center text-sm font-semibold">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label} quantity`}
        onClick={onIncrement}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-r-lg hover:bg-surface"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  )
}

function ProductGradeCard({ product, quantity, onQuantityChange, onAdd }) {
  const updateQuantity = (delta) => {
    onQuantityChange(
      Math.min(product.stockCrates, Math.max(product.minimumCrates, quantity + delta)),
    )
  }

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{product.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-mute">
            <Icon name="leaf" className="h-3.5 w-3.5" />
            {product.description}
          </p>
        </div>
        <GradeBadge grade={product.grade} />
      </div>
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-leaf">
        <Icon name="shield" className="h-3.5 w-3.5" />
        Sample farm listing
      </span>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-bold">
            {formatPeso(product.pricePerKg)}
            <span className="text-sm font-medium text-mute">/kg</span>
          </p>
          <p className="text-sm text-mute">
            {formatPeso(product.pricePerKg * MOCK_CRATE_WEIGHT_KG)} per {MOCK_CRATE_WEIGHT_KG}-kg crate
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{product.stockCrates} crates available</p>
          <p className="text-mute">MOQ {product.minimumCrates} crates</p>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-mute">
        <Icon name="clock" className="h-4 w-4" />
        Delivery window: {product.deliveryWindow}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <QuantitySelector
          value={quantity}
          label={product.name}
          onDecrement={() => updateQuantity(-1)}
          onIncrement={() => updateQuantity(1)}
        />
        <button
          type="button"
          onClick={() => onAdd(product)}
          className="min-h-11 flex-1 rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
        >
          Add to Order
        </button>
      </div>
    </Card>
  )
}

function PaymentMethodSelector({ paymentMethod, onChange, reference, onReferenceChange }) {
  const methods = [
    ['cod', 'Cash on Delivery (COD)', 'Pay upon crate inspection and drop-off'],
    ['gcash', 'GCash', 'E-wallet payment (reference verification is not connected)'],
  ]

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Payment method</p>
      <div className="space-y-2">
        {methods.map(([value, title, description]) => (
          <label
            key={value}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              paymentMethod === value ? 'border-gold bg-gold-soft' : 'border-line bg-white'
            }`}
          >
            <input
              type="radio"
              name="payment-method"
              value={value}
              checked={paymentMethod === value}
              onChange={() => onChange(value)}
              className="mt-1 accent-green-700"
            />
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-mute">{description}</span>
            </span>
          </label>
        ))}
      </div>
      {paymentMethod === 'gcash' && (
        <div className="mt-3 rounded-lg border border-line bg-surface p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-mute text-center text-xs text-mute">
              Sample QR
            </div>
            <div>
              <p className="text-xs text-mute">Sample farm GCash details (not live)</p>
              <p className="font-semibold">0917 555 0188</p>
              <p className="text-xs text-mute">Dela Cruz Family Farm</p>
            </div>
          </div>
          <label htmlFor="gcash-reference" className="mb-1 mt-3 block text-sm font-medium">
            GCash reference number
          </label>
          <Input
            id="gcash-reference"
            inputMode="numeric"
            maxLength={13}
            placeholder="13-digit reference no."
            value={reference}
            onChange={(event) => onReferenceChange(event.target.value.replace(/\D/g, ''))}
          />
          <p className="mt-1 text-xs text-mute">
            {reference.length}/13 digits. Payment verification is not connected.
          </p>
        </div>
      )}
    </div>
  )
}

function OrderSummary() {
  const [gradeFilter, setGradeFilter] = useState('All')
  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(MOCK_FARM_STOCK.map((product) => [product.id, product.minimumCrates])),
  )
  const [cart, setCart] = useState({})
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [reference, setReference] = useState('')
  const [address, setAddress] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [deliveryTime, setDeliveryTime] = useState('5:00–7:00 AM')
  const products = MOCK_FARM_STOCK.filter(
    (product) => gradeFilter === 'All' || product.grade === gradeFilter,
  )
  const totals = useMemo(
    () => calculateOrderTotals(MOCK_FARM_STOCK, cart),
    [cart],
  )

  function setProductQuantity(productId, nextQuantity) {
    setQuantities((current) => ({ ...current, [productId]: nextQuantity }))
  }

  function addProduct(product) {
    setCart((current) => ({
      ...current,
      [product.id]: Math.min(
        product.stockCrates,
        (current[product.id] ?? 0) + quantities[product.id],
      ),
    }))
  }

  function changeCartQuantity(product, delta) {
    setCart((current) => {
      const next = (current[product.id] ?? 0) + delta
      if (next <= 0) {
        const updated = { ...current }
        delete updated[product.id]
        return updated
      }

      return { ...current, [product.id]: Math.min(product.stockCrates, next) }
    })
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="font-semibold">Dela Cruz Family Farm</p>
            <p className="text-sm text-mute">
              Sample listings priced by size and appearance. Stock and prices are temporary mock data.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4" aria-label="Filter products by grade">
            {['All', 'Grade A', 'Grade B', 'Grade C'].map((grade) => (
              <button
                key={grade}
                type="button"
                aria-pressed={gradeFilter === grade}
                onClick={() => setGradeFilter(grade)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  gradeFilter === grade
                    ? 'border-gold bg-gold text-ink'
                    : 'border-line bg-white text-mute hover:text-ink'
                }`}
              >
                {grade === 'All' ? 'All grades' : grade}
              </button>
            ))}
          </div>
        </Card>
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((product) => (
            <ProductGradeCard
              key={product.id}
              product={product}
              quantity={quantities[product.id]}
              onQuantityChange={(quantity) => setProductQuantity(product.id, quantity)}
              onAdd={addProduct}
            />
          ))}
          {!products.length && (
            <p className="p-6 text-center text-sm text-mute md:col-span-2">
              No sample products match this grade.
            </p>
          )}
        </div>
      </div>

      <Card className="p-5 xl:sticky xl:top-24">
        <h2 className="text-lg font-semibold">Bulk order summary</h2>
        <p className="mt-1 text-xs text-mute">Preview only — no order will be submitted.</p>
        <div className="mt-3 space-y-3">
          {totals.items.length ? (
            totals.items.map((product) => (
              <div key={product.id} className="rounded-lg border border-line bg-surface p-3">
                <div className="flex justify-between gap-2">
                  <p className="text-sm font-semibold">{product.name}</p>
                  <p className="whitespace-nowrap text-sm font-semibold">
                    {formatPeso(cart[product.id] * MOCK_CRATE_WEIGHT_KG * product.pricePerKg)}
                  </p>
                </div>
                <p className="mt-0.5 text-xs text-mute">{product.grade} · Dela Cruz Family Farm</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <QuantitySelector
                    value={cart[product.id]}
                    label={product.name}
                    onDecrement={() => changeCartQuantity(product, -1)}
                    onIncrement={() => changeCartQuantity(product, 1)}
                  />
                  <span className="text-right text-xs text-mute">
                    {cart[product.id]} crates · {cart[product.id] * MOCK_CRATE_WEIGHT_KG} kg
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-mute">
              No items yet. Add a sample lot to start your order.
            </p>
          )}
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="delivery-address" className="mb-1 block text-sm font-medium">
              Delivery address
            </label>
            <Input
              id="delivery-address"
              autoComplete="street-address"
              placeholder="Enter delivery address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="delivery-date" className="mb-1 block text-sm font-medium">Date</label>
              <Input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(event) => setDeliveryDate(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="delivery-time" className="mb-1 block text-sm font-medium">Time</label>
              <select
                id="delivery-time"
                value={deliveryTime}
                onChange={(event) => setDeliveryTime(event.target.value)}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
              >
                <option>5:00–7:00 AM</option>
                <option>7:00–9:00 AM</option>
                <option>1:00–2:00 PM</option>
              </select>
            </div>
          </div>
          <PaymentMethodSelector
            paymentMethod={paymentMethod}
            onChange={setPaymentMethod}
            reference={reference}
            onReferenceChange={setReference}
          />
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-mute">Subtotal ({totals.crateCount} crates)</dt>
            <dd>{formatPeso(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-mute">Logistics and crate fee ({formatPeso(MOCK_LOGISTICS_FEE_PER_CRATE)}/crate)</dt>
            <dd>{formatPeso(totals.logisticsFee)}</dd>
          </div>
          <div className="flex justify-between pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatPeso(totals.total)}</dd>
          </div>
        </dl>
        <div
          role="status"
          className="mt-4 rounded-lg border border-gold/40 bg-gold-soft/60 p-3 text-sm text-ink"
        >
          Order submission is unavailable until a backend order endpoint is added. No order has been placed.
        </div>
        <button
          type="button"
          disabled
          title="Order API is not available"
          className="mt-3 w-full cursor-not-allowed rounded-lg bg-leaf px-4 py-3 text-sm font-semibold text-white opacity-60"
        >
          Order API not connected
        </button>
      </Card>
    </div>
  )
}

export default function PlaceOrder() {
  return <OrderSummary />
}
