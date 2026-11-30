import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import { fetchMyOrders } from '../../lib/orders.js'

const ORDER_FILTERS = [
  ['all', 'All Orders'],
  ['PENDING', 'Pending'],
  ['APPROVED', 'Approved'],
  ['REJECTED', 'Rejected'],
  ['COMPLETED', 'Completed'],
]

const STATUS_STYLES = {
  PENDING: 'bg-orange-100 text-ripe',
  APPROVED: 'bg-gold-soft text-turn',
  REJECTED: 'bg-red-100 text-red-700',
  COMPLETED: 'bg-leaf-soft text-leaf-deep',
}

const PAYMENT_METHOD_LABELS = {
  GCASH: 'GCash',
  COD: 'Cash on Delivery',
}

const PAYMENT_STATUS_LABELS = {
  PENDING_VERIFICATION: 'Awaiting Verification',
  UNPAID: 'Unpaid',
  PAID: 'Paid',
}

const DELIVERY_STEPS = [
  ['SCHEDULED', 'Scheduled'],
  ['PREPARING', 'Preparing'],
  ['OUT_FOR_DELIVERY', 'Out for Delivery'],
  ['DELIVERED', 'Delivered'],
]

function formatPeso(value) {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount)
    ? `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '—'
}

function formatDate(value) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('en-PH')
    : 'Date unavailable'
}

function formatDeliveryDate(value) {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
}

function formatWeight(value) {
  if (value == null || value === '') return 'Weight not recorded'
  const weight = Number(value)
  return Number.isFinite(weight)
    ? `${weight.toLocaleString('en-PH')} kg`
    : 'Weight unavailable'
}

function StatusBadge({ status }) {
  const label = status
    ? status.charAt(0) + status.slice(1).toLowerCase()
    : 'Status unavailable'

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status] || 'bg-slate-100 text-mute'}`}>
      {label}
    </span>
  )
}

function paymentMethodLabel(paymentMethod) {
  if (paymentMethod == null) return 'Not recorded (legacy order)'
  return PAYMENT_METHOD_LABELS[paymentMethod] || 'Unknown'
}

function paymentStatusLabel(paymentStatus) {
  if (paymentStatus == null) return 'Not recorded (legacy order)'
  return PAYMENT_STATUS_LABELS[paymentStatus] || 'Unknown'
}

function paymentInstructions(order) {
  if (order.paymentMethod === 'GCASH') {
    if (order.paymentStatus === 'PAID') return 'Your GCash payment has been received and verified.'
    if (order.paymentStatus === 'PENDING_VERIFICATION') {
      return 'Pay using the official GCash QR code shown at checkout. An administrator must verify receipt before this is marked paid.'
    }
    return 'GCash was selected, but the payment status is not recorded. Contact support for help.'
  }

  if (order.paymentMethod === 'COD') {
    if (order.paymentStatus === 'PAID') return 'Cash receipt has been confirmed.'
    if (order.paymentStatus === 'UNPAID') {
      return 'Pay cash when your order is delivered. An administrator records payment after receiving the cash.'
    }
    return 'Cash on Delivery was selected, but the payment status is not recorded.'
  }

  if (order.paymentMethod == null || order.paymentStatus == null) {
    return 'Payment details were not recorded for this legacy order.'
  }

  return 'Payment details are unavailable. Contact support for help.'
}

function DeliveryProgress({ order }) {
  const activeIndex = DELIVERY_STEPS.findIndex(([status]) => status === order.deliveryStatus)

  if (activeIndex < 0) {
    return (
      <section aria-label="Delivery information" className="mt-4 rounded-lg border border-line bg-surface p-3">
        <h2 className="text-sm font-semibold">Delivery</h2>
        <p className="mt-2 text-sm text-mute">Delivery not yet scheduled.</p>
      </section>
    )
  }

  const expectedDate = formatDeliveryDate(order.expectedDeliveryDate)
  return (
    <section aria-label="Delivery information" className="mt-4 rounded-lg border border-line bg-surface p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Delivery progress</h2>
        <p className="text-sm">
          <span className="font-semibold">Expected:</span>{' '}
          {expectedDate || 'Date unavailable'}
        </p>
      </div>
      <ol aria-label="Delivery progress timeline" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DELIVERY_STEPS.map(([status, label], index) => {
          const reached = index <= activeIndex
          const current = index === activeIndex
          return (
            <li
              key={status}
              aria-current={current ? 'step' : undefined}
              className={`flex items-center gap-2 text-xs font-medium sm:flex-col sm:items-start ${
                reached ? 'text-leaf-deep' : 'text-mute'
              }`}
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                reached ? 'border-leaf bg-leaf text-white' : 'border-line bg-white'
              }`}>
                {index < activeIndex ? '✓' : index + 1}
              </span>
              <span>{label}</span>
            </li>
          )
        })}
      </ol>
      {order.deliveryNotes?.trim() && (
        <p className="mt-4 border-t border-line pt-3 text-sm">
          <span className="font-semibold">Delivery notes:</span> {order.deliveryNotes}
        </p>
      )}
      {order.deliveredAt && (
        <p className="mt-2 text-sm text-mute">
          Delivered {formatDate(order.deliveredAt)}
        </p>
      )}
    </section>
  )
}

function OrderCard({ order, selected }) {
  const items = Array.isArray(order.items) ? order.items : []

  return (
    <article className={`rounded-xl border border-line bg-white p-4 sm:p-5 ${
      selected ? 'ring-2 ring-leaf ring-offset-2' : ''
    }`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold">Order #{order.id ?? '—'}</p>
          <p className="text-sm text-mute">Placed {formatDate(order.orderDate)}</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="font-display text-2xl font-bold">{formatPeso(order.totalPrice)}</p>
          <StatusBadge status={order.status} />
        </div>
      </div>
      <section aria-label="Payment information" className="mt-4 rounded-lg border border-line bg-surface p-3">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <p><span className="font-semibold">Payment method:</span> {paymentMethodLabel(order.paymentMethod)}</p>
          <p><span className="font-semibold">Payment status:</span> {paymentStatusLabel(order.paymentStatus)}</p>
        </div>
        {order.paymentMethod === 'GCASH' && (
          <p className="mt-2 break-all text-sm">
            <span className="font-semibold">GCash Reference Number:</span>{' '}
            {order.gcashReferenceNumber || 'Not recorded (legacy order)'}
          </p>
        )}
        <p className="mt-2 text-sm text-mute">{paymentInstructions(order)}</p>
      </section>
      <DeliveryProgress order={order} />
      <div className="mt-4 border-t border-line pt-3">
        <h2 className="text-sm font-semibold">Order items</h2>
        {items.length ? (
          <ul className="mt-2 divide-y divide-line">
            {items.map((item, index) => (
              <li key={item.id ?? `${order.id}-${index}`} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 first:pt-1 last:pb-1">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.productName || 'Product unavailable'}</p>
                  <p className="mt-1 text-sm text-mute">
                    {item.crateId != null && <span>Crate #{item.crateId} · </span>}
                    {formatWeight(item.crateWeightKg)}
                    {item.quantity != null && ` · Qty ${item.quantity}`}
                  </p>
                  <p className="mt-1 text-sm text-mute">
                    {formatPeso(item.unitPrice)} / kg
                  </p>
                </div>
                <p className="whitespace-nowrap text-sm font-semibold">
                  {formatPeso(item.subtotal)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-mute">Item details unavailable.</p>
        )}
      </div>
    </article>
  )
}

export default function MyOrders({ selectedOrderId = null }) {
  const { token } = useAuth()
  const [filter, setFilter] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    fetchMyOrders(token)
      .then((nextOrders) => {
        if (active) setOrders(nextOrders)
      })
      .catch((error) => {
        if (active) {
          setOrders([])
          setLoadError(error.message || 'Unable to load your orders.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [retryCount, token])

  useEffect(() => {
    if (loading || selectedOrderId == null) return
    const targetOrder = document.getElementById(`customer-order-${selectedOrderId}`)
    targetOrder?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [loading, orders, selectedOrderId])

  function retryOrders() {
    setLoading(true)
    setLoadError('')
    setRetryCount((count) => count + 1)
  }

  const visibleOrders = useMemo(
    () => orders.filter((order) => filter === 'all' || order.status === filter),
    [filter, orders],
  )

  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders">
        {ORDER_FILTERS.map(([id, label]) => {
          const count = id === 'all' ? orders.length : orders.filter((order) => order.status === id).length
          const selected = filter === id

          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter(id)}
              className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                selected
                  ? 'border-gold bg-gold text-ink'
                  : 'border-line bg-white text-mute hover:text-ink'
              }`}
            >
              {label} ({count})
            </button>
          )
        })}
      </div>

      {loading ? (
        <div role="status" className="rounded-xl border border-line bg-white p-6 text-sm text-mute">
          Loading your orders...
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{loadError}</p>
          <button
            type="button"
            disabled={loading}
            onClick={retryOrders}
            className="mt-2 font-semibold underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      ) : visibleOrders.length ? (
        visibleOrders.map((order) => (
          <div id={`customer-order-${order.id}`} key={order.id}>
            <OrderCard
              order={order}
              selected={String(order.id) === String(selectedOrderId)}
            />
          </div>
        ))
      ) : (
        <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-mute">
          {orders.length ? 'No orders in this status.' : 'You have not placed any orders yet.'}
        </div>
      )}
    </div>
  )
}
