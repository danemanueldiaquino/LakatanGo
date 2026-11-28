import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import {
  approveAdminOrder,
  completeAdminOrder,
  fetchAdminOrders,
  markAdminOrderPaid,
  rejectAdminOrder,
} from '../../lib/admin.js'

const statusTabs = [
  { label: 'All', status: 'all' },
  { label: 'Pending', status: 'PENDING' },
  { label: 'Approved', status: 'APPROVED' },
  { label: 'Rejected', status: 'REJECTED' },
  { label: 'Completed', status: 'COMPLETED' },
]

const PAYMENT_METHOD_LABELS = {
  GCASH: 'GCash',
  COD: 'Cash on Delivery',
}

const PAYMENT_STATUS_LABELS = {
  PENDING_VERIFICATION: 'Awaiting Verification',
  UNPAID: 'Unpaid',
  PAID: 'Paid',
}

function formatPeso(value) {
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

function formatWeight(value) {
  const weight = Number(value)
  return Number.isFinite(weight) ? `${weight.toLocaleString('en-PH')} kg` : 'Weight unavailable'
}

function getOrderSubtotal(order) {
  return (order.items || []).reduce((total, item) => {
    const subtotal = Number(item.subtotal)
    return total + (Number.isFinite(subtotal) ? subtotal : 0)
  }, 0)
}

function paymentMethodLabel(paymentMethod) {
  if (paymentMethod == null) return 'Not recorded (legacy order)'
  return PAYMENT_METHOD_LABELS[paymentMethod] || 'Unknown'
}

function paymentStatusLabel(paymentStatus) {
  if (paymentStatus == null) return 'Not recorded (legacy order)'
  return PAYMENT_STATUS_LABELS[paymentStatus] || 'Unknown'
}

function OrderActions({ order, busy, onAction }) {
  const actions = []
  if (order.status === 'PENDING') {
    actions.push(['approve', 'Approve'])
  }
  if (order.status === 'PENDING' || order.status === 'APPROVED') {
    actions.push(['reject', 'Reject'])
  }
  if (order.status === 'APPROVED') {
    actions.push(['complete', 'Complete'])
  }
  if (order.paymentStatus !== 'PAID') {
    actions.push(['markPaid', 'Mark Paid'])
  }

  if (!actions.length) return <span className="text-mute">—</span>

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(([action, label]) => (
        <button
          key={action}
          type="button"
          disabled={busy}
          onClick={() => onAction(action, order)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
            action === 'reject'
              ? 'border border-line bg-white text-mute hover:text-ink'
              : 'bg-gold text-ink hover:bg-gold-deep'
          }`}
        >
          {busy ? 'Updating...' : label}
        </button>
      ))}
    </div>
  )
}

export default function ManageOrders() {
  const { token } = useAuth()
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyOrderId, setBusyOrderId] = useState(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setOrders(await fetchAdminOrders(token))
    } catch (error) {
      setLoadError(error.message || 'Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    let active = true
    fetchAdminOrders(token)
      .then((nextOrders) => {
        if (active) setOrders(nextOrders)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load orders.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const visibleOrders = useMemo(
    () => orders.filter((order) => filter === 'all' || order.status === filter),
    [filter, orders],
  )

  async function handleAction(action, order) {
    const actionRequest = {
      approve: approveAdminOrder,
      reject: rejectAdminOrder,
      complete: completeAdminOrder,
      markPaid: markAdminOrderPaid,
    }[action]

    const id = order.id
    if (action === 'markPaid') {
      const method = order.paymentMethod === 'GCASH'
        ? 'GCash payment'
        : order.paymentMethod === 'COD'
          ? 'cash collection'
          : 'payment'
      if (!window.confirm(`Confirm that ${method} has been received and verified for order #${id}?`)) {
        return
      }
    }

    setBusyOrderId(id)
    setActionError('')
    try {
      await actionRequest(token, id)
      await loadOrders()
    } catch (error) {
      setActionError(error.message || 'Unable to update the order.')
    } finally {
      setBusyOrderId(null)
    }
  }

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-mute">
        Review customer orders, crate details, and order totals. Update order status as it moves through fulfillment.
      </p>
      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </p>
      )}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders by status">
        {statusTabs.map(({ label, status }) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={filter === status}
            onClick={() => setFilter(status)}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              filter === status
                ? 'border-gold bg-gold text-ink'
                : 'border-line bg-white text-mute hover:text-ink'
            }`}
          >
            {label} ({status === 'all'
              ? orders.length
              : orders.filter((order) => order.status === status).length})
          </button>
        ))}
      </div>
      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{loadError}</p>
          <button type="button" onClick={loadOrders} className="mt-2 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      <section className="overflow-hidden rounded-xl border border-line bg-white">
        {loading ? (
          <p role="status" className="p-5 text-sm text-mute">Loading orders...</p>
        ) : !loadError && !visibleOrders.length ? (
          <p className="px-5 py-12 text-center text-sm text-mute">
            {orders.length ? 'No orders in this status.' : 'No orders have been placed yet.'}
          </p>
        ) : !loadError && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1320px] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-left text-xs text-mute">
                  {['Order ID / Date', 'Customer', 'Contact / Address', 'Crates / Weight / Subtotal', 'Order subtotal', 'Total', 'Order status', 'Payment method', 'Payment status', 'Actions'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-5 py-2.5 font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap px-5 py-4 align-top">
                      <p className="font-semibold">#{order.id}</p>
                      <p className="mt-1 text-xs text-mute">{formatDate(order.orderDate)}</p>
                    </td>
                    <td className="max-w-[200px] px-5 py-4 align-top font-medium">
                      {order.customerName || 'Customer unavailable'}
                    </td>
                    <td className="max-w-[240px] px-5 py-4 align-top">
                      <p>{order.contactNumber || 'Contact unavailable'}</p>
                      <p className="mt-1 text-xs text-mute">{order.deliveryAddress || 'Address unavailable'}</p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      {(order.items || []).map((item) => (
                        <div key={item.id || `${order.id}-${item.crateId}`} className="mb-2 last:mb-0">
                          <p className="font-medium">
                            {item.productName || 'Product unavailable'}
                            {item.crateId != null && <span className="text-mute"> · Crate #{item.crateId}</span>}
                          </p>
                          <p className="text-xs text-mute">
                            {formatWeight(item.crateWeightKg)}
                            {item.quantity != null && ` · Qty ${item.quantity}`}
                            {` · ${formatPeso(item.subtotal)}`}
                          </p>
                        </div>
                      ))}
                      {!order.items?.length && <span className="text-mute">Crate details unavailable</span>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 align-top font-medium">
                      {formatPeso(getOrderSubtotal(order))}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 align-top font-semibold">
                      {formatPeso(order.totalPrice)}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className="inline-block rounded-full bg-surface px-2.5 py-1 text-xs font-semibold">
                        {order.status || 'Status unavailable'}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top">
                      {paymentMethodLabel(order.paymentMethod)}
                    </td>
                    <td className="px-5 py-4 align-top">
                      {paymentStatusLabel(order.paymentStatus)}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <OrderActions
                        order={order}
                        busy={busyOrderId === order.id}
                        onAction={handleAction}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
