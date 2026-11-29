import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import { Icon } from '../../components/customer/CustomerWorkspace.jsx'
import { fetchCustomerDashboard } from '../../lib/customer.js'

function Card({ children, className = '' }) {
  return (
    <section className={`rounded-xl border border-line bg-white ${className}`}>
      {children}
    </section>
  )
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

function formatCount(value) {
  const count = Number(value)
  return Number.isFinite(count) ? count.toLocaleString('en-PH') : '—'
}

function DashboardStatCard({ label, value, detail, icon }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-mute">{label}</p>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-soft text-turn">
          <Icon name={icon} className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs font-medium text-leaf">{detail}</p>
    </Card>
  )
}

function StockAvailabilityCard({ product }) {
  const grade = product.gradeName
    || product.gradeCode
    || (product.gradeId != null ? `Grade ID ${product.gradeId}` : 'Grade not assigned')

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold">{product.name}</p>
        <span className="whitespace-nowrap text-sm font-semibold">
          {product.availableStock ?? '—'} crates
        </span>
      </div>
      <p className="mt-2 text-xs text-mute">{grade}</p>
    </div>
  )
}

function CatalogStatus({ loading, error, onRetry, products }) {
  if (loading) {
    return <p role="status" className="mt-4 text-sm text-mute">Loading available products...</p>
  }

  if (error) {
    return (
      <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p role="alert">{error}</p>
        <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">
          Retry
        </button>
      </div>
    )
  }

  if (!products.length) {
    return <p className="mt-4 text-sm text-mute">No products are currently available.</p>
  }

  return null
}

const ORDER_STATUS_STYLES = {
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

function StatusBadge({ status }) {
  const label = status
    ? status.charAt(0) + status.slice(1).toLowerCase()
    : 'Not recorded'

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STATUS_STYLES[status] || 'bg-slate-100 text-mute'}`}>
      {label}
    </span>
  )
}

function RecentOrderItems({ items }) {
  if (!items?.length) return <span className="text-mute">Item details unavailable.</span>

  return (
    <ul className="space-y-1">
      {items.map((item, index) => {
        const weight = item.crateWeightKg == null || item.crateWeightKg === ''
          ? 'Weight not recorded'
          : `${Number(item.crateWeightKg).toLocaleString('en-PH')} kg`
        return (
          <li key={item.id ?? index} className="min-w-[140px]">
            <p className="font-medium">{item.productName || 'Product unavailable'}</p>
            <p className="text-xs text-mute">{weight}</p>
          </li>
        )
      })}
    </ul>
  )
}

function RecentOrdersTable({ onViewAll, dashboard, loading, error, onRetry }) {
  return (
    <Card>
      <div className="flex items-center justify-between p-5 pb-3">
        <h2 className="text-lg font-semibold">Recent orders</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-sm font-semibold text-leaf hover:underline"
        >
          View all orders
        </button>
      </div>
      {loading ? (
        <p role="status" className="border-t border-line p-6 text-center text-sm text-mute">
          Loading your dashboard...
        </p>
      ) : error ? (
        <div className="border-t border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <p role="alert">{error}</p>
          <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">
            Retry
          </button>
        </div>
      ) : dashboard?.recentOrders.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-sm">
            <thead>
              <tr className="border-y border-line bg-surface text-left text-xs text-mute">
                {['Order ID', 'Ordered on', 'Product and crate weight', 'Total', 'Order status', 'Payment method', 'Payment status'].map(
                  (heading) => (
                    <th key={heading} className="px-5 py-2.5 font-medium">
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {dashboard.recentOrders.map((order) => (
                <tr key={order.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap px-5 py-3 font-semibold">#{order.id}</td>
                  <td className="whitespace-nowrap px-5">{formatDate(order.orderDate)}</td>
                  <td className="px-5 py-3"><RecentOrderItems items={order.items} /></td>
                  <td className="whitespace-nowrap px-5 font-semibold">{formatPeso(order.totalPrice)}</td>
                  <td className="px-5"><StatusBadge status={order.status} /></td>
                  <td className="px-5">{PAYMENT_METHOD_LABELS[order.paymentMethod] || (order.paymentMethod == null ? 'Not recorded' : 'Unknown')}</td>
                  <td className="px-5">{PAYMENT_STATUS_LABELS[order.paymentStatus] || (order.paymentStatus == null ? 'Not recorded' : 'Unknown')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-t border-line p-10 text-center text-sm text-mute">
          You have not placed any orders yet.
        </p>
      )}
    </Card>
  )
}

export default function DashboardOverview({
  products,
  loading,
  error,
  onRetry,
  onViewCatalog,
  onViewOrders,
}) {
  const { token } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardRetryCount, setDashboardRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    fetchCustomerDashboard(token)
      .then((response) => {
        if (active) setDashboard(response)
      })
      .catch((loadError) => {
        if (active) setDashboardError(loadError.message || 'Unable to load your dashboard.')
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })

    return () => {
      active = false
    }
  }, [dashboardRetryCount, token])

  function retryDashboard() {
    setDashboardLoading(true)
    setDashboardError('')
    setDashboardRetryCount((count) => count + 1)
  }

  const statsReady = !dashboardLoading && !dashboardError && dashboard
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Active Orders"
          value={statsReady ? formatCount(dashboard.activeOrders) : dashboardLoading ? '…' : '—'}
          detail="Pending or approved"
          icon="box"
        />
        <DashboardStatCard
          label="Volume This Month"
          value={statsReady ? `${Number(dashboard.volumeThisMonthKg).toLocaleString('en-PH')} kg` : dashboardLoading ? '…' : '—'}
          detail="Based on saved crate weights"
          icon="trend"
        />
        <DashboardStatCard
          label="Arriving Today"
          value={statsReady && dashboard.arrivingToday != null ? formatCount(dashboard.arrivingToday) : statsReady ? 'Not tracked' : dashboardLoading ? '…' : '—'}
          detail="Scheduled for today and not yet delivered"
          icon="truck"
        />
        <DashboardStatCard
          label="Awaiting Payment"
          value={statsReady ? formatCount(dashboard.awaitingPayment) : dashboardLoading ? '…' : '—'}
          detail="GCash verification or COD unpaid"
          icon="clock"
        />
      </div>
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Available products</h2>
          <button
            type="button"
            onClick={onViewCatalog}
            className="text-sm font-semibold text-leaf hover:underline"
          >
            Browse catalog
          </button>
        </div>
        <CatalogStatus
          loading={loading}
          error={error}
          onRetry={onRetry}
          products={products}
        />
        {!loading && !error && products.length > 0 && (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <StockAvailabilityCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </Card>
      <RecentOrdersTable
        onViewAll={onViewOrders}
        dashboard={dashboard}
        loading={dashboardLoading}
        error={dashboardError}
        onRetry={retryDashboard}
      />
    </div>
  )
}
