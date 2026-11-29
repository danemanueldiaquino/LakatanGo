import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import {
  fetchAdminDeliveries,
  scheduleAdminDelivery,
  updateAdminDeliveryDate,
  updateAdminDeliveryNotes,
  updateAdminDeliveryStatus,
} from '../../lib/admin.js'

const NEXT_STATUS = {
  SCHEDULED: ['PREPARING', 'Mark Preparing'],
  PREPARING: ['OUT_FOR_DELIVERY', 'Mark Out for Delivery'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'Mark Delivered'],
}

const STATUS_LABELS = {
  SCHEDULED: 'Scheduled',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for Delivery',
}

function formatPeso(value) {
  const amount = Number(value)
  return Number.isFinite(amount)
    ? `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '—'
}

function DeliveryCard({ order, busy, onDate, onNotes, onProgress }) {
  const [deliveryDate, setDeliveryDate] = useState(order.expectedDeliveryDate || '')
  const [notes, setNotes] = useState(order.deliveryNotes || '')
  const nextStatus = NEXT_STATUS[order.deliveryStatus]

  function saveDate(event) {
    event.preventDefault()
    if (deliveryDate) onDate(order, deliveryDate)
  }

  function saveNotes(event) {
    event.preventDefault()
    onNotes(order, notes)
  }

  function progress() {
    if (!nextStatus) return
    if (nextStatus[0] === 'DELIVERED'
      && !window.confirm(`Confirm that order #${order.id} has been delivered? This also completes the order and marks its reserved crates as sold.`)) {
      return
    }
    onProgress(order, nextStatus[0])
  }

  return (
    <article className="rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">Order #{order.id}</h2>
          <p className="mt-1 text-sm font-medium">{order.customerName || 'Customer unavailable'}</p>
          <p className="mt-1 break-words text-sm text-mute">{order.deliveryAddress || 'Address unavailable'}</p>
          <p className="mt-1 text-sm text-mute">{order.contactNumber || 'Contact unavailable'}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-mute">Order total</p>
          <p className="font-semibold">{formatPeso(order.totalPrice)}</p>
          <span className="mt-2 inline-block rounded-full bg-gold-soft px-2.5 py-1 text-xs font-semibold text-turn">
            {order.deliveryStatus ? STATUS_LABELS[order.deliveryStatus] : 'Not scheduled'}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-2">
        <form onSubmit={saveDate} className="space-y-2">
          <label htmlFor={`delivery-date-${order.id}`} className="block text-sm font-semibold">
            Expected delivery date
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={`delivery-date-${order.id}`}
              type="date"
              required
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !deliveryDate}
              className="rounded-lg bg-gold px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Saving...' : order.deliveryStatus ? 'Update date' : 'Schedule'}
            </button>
          </div>
        </form>

        <form onSubmit={saveNotes} className="space-y-2">
          <label htmlFor={`delivery-notes-${order.id}`} className="block text-sm font-semibold">
            Delivery notes
          </label>
          <textarea
            id={`delivery-notes-${order.id}`}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional instructions for this delivery"
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            disabled={busy || !order.deliveryStatus}
          />
          <button
            type="submit"
            disabled={busy || !order.deliveryStatus}
            className="rounded-lg border border-line px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save notes
          </button>
          {!order.deliveryStatus && (
            <p className="text-xs text-mute">Schedule the delivery before adding notes.</p>
          )}
        </form>
      </div>

      {nextStatus && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2 text-sm">
            Current progress: <span className="font-semibold">{STATUS_LABELS[order.deliveryStatus]}</span>
          </p>
          <button
            type="button"
            onClick={progress}
            disabled={busy}
            className="rounded-lg bg-leaf px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Updating...' : nextStatus[1]}
          </button>
        </div>
      )}
    </article>
  )
}

export default function ManageDeliveries() {
  const { token } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyOrderId, setBusyOrderId] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  const loadDeliveries = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setOrders(await fetchAdminDeliveries(token))
    } catch (error) {
      setLoadError(error.message || 'Unable to load deliveries.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    let active = true
    fetchAdminDeliveries(token)
      .then((nextOrders) => {
        if (active) setOrders(nextOrders)
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load deliveries.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [retryCount, token])

  async function runAction(order, request) {
    setBusyOrderId(order.id)
    setActionError('')
    try {
      await request()
      await loadDeliveries()
    } catch (error) {
      setActionError(error.message || 'Unable to update delivery information.')
    } finally {
      setBusyOrderId(null)
    }
  }

  function retry() {
    setLoading(true)
    setLoadError('')
    setRetryCount((count) => count + 1)
  }

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-mute">
        Schedule approved orders, keep delivery instructions current, and move each delivery through its progress steps.
        Marking an order delivered also completes the order and updates its crates.
      </p>
      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </p>
      )}
      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{loadError}</p>
          <button type="button" onClick={retry} className="mt-2 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <p role="status" className="rounded-xl border border-line bg-white p-5 text-sm text-mute">
          Loading deliveries...
        </p>
      ) : !loadError && orders.length ? (
        <div className="grid gap-4">
          {orders.map((order) => (
            <DeliveryCard
              key={`${order.id}-${order.expectedDeliveryDate || ''}-${order.deliveryStatus || ''}-${order.deliveryNotes || ''}`}
              order={order}
              busy={busyOrderId === order.id}
              onDate={(item, date) => runAction(item, () => (
                item.deliveryStatus
                  ? updateAdminDeliveryDate(token, item.id, date)
                  : scheduleAdminDelivery(token, item.id, {
                    expectedDeliveryDate: date,
                    deliveryNotes: item.deliveryNotes,
                  })
              ))}
              onNotes={(item, notes) => runAction(item, () => (
                updateAdminDeliveryNotes(token, item.id, notes)
              ))}
              onProgress={(item, status) => runAction(item, () => (
                updateAdminDeliveryStatus(token, item.id, status)
              ))}
            />
          ))}
        </div>
      ) : !loadError ? (
        <div className="rounded-xl border border-line bg-white px-5 py-12 text-center text-sm text-mute">
          No approved orders need delivery scheduling or updates.
        </div>
      ) : null}
    </div>
  )
}
