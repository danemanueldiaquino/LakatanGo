import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import AdminIcon from '../../components/admin/AdminIcon.jsx'
import { fetchAdminDashboard } from '../../lib/admin.js'

const periods = [
  { value: 'daily', label: 'Daily · last 7 days' },
  { value: 'weekly', label: 'Weekly · last 8 weeks' },
  { value: 'monthly', label: 'Monthly · last 12 months' },
]

function Card({ children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-white ${className}`}>
      {children}
    </section>
  )
}

function StatCard({ label, value, detail, icon }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-mute">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-turn">
          <AdminIcon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 break-words font-display text-2xl font-bold sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs font-medium text-mute">{detail}</p>
    </Card>
  )
}

function DataState({ loading, error, retry, children }) {
  if (loading) {
    return <p role="status" className="rounded-xl border border-line bg-white p-8 text-center text-sm text-mute">Loading dashboard data...</p>
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        <p role="alert">{error}</p>
        <button type="button" onClick={retry} className="mt-2 font-semibold underline">
          Retry
        </button>
      </div>
    )
  }

  return children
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

function formatBucketDate(value, period) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  if (period === 'daily') {
    return new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric' }).format(date)
  }
  if (period === 'monthly') {
    return new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit' }).format(date)
  }
  return new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(date)
}

function StatusBadge({ value }) {
  const style = value === 'COMPLETED' || value === 'PAID'
    ? 'bg-leaf-soft text-leaf-deep'
    : value === 'PENDING' || value === 'PENDING_VERIFICATION' || value === 'UNPAID'
      ? 'bg-gold-soft text-turn'
      : 'bg-surface text-mute'
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      {value || 'Not recorded'}
    </span>
  )
}

function SalesChart({ sales, period }) {
  const highest = Math.max(...sales.map((bucket) => Number(bucket.total) || 0), 0)

  if (!sales.length) {
    return <p className="py-10 text-center text-sm text-mute">No sales data is available for this period.</p>
  }

  return (
    <div
      role="img"
      aria-label={`${period} completed-order sales chart`}
      className="mt-5 flex min-h-56 items-end gap-2 border-b border-line px-1 sm:gap-3"
    >
      {sales.map((bucket) => {
        const total = Number(bucket.total) || 0
        const height = highest > 0 && total > 0 ? Math.max((total / highest) * 100, 4) : 0
        return (
          <div
            key={bucket.date}
            className="flex h-56 min-w-0 flex-1 flex-col items-center justify-end gap-2"
            title={`${bucket.date}: ${formatPeso(bucket.total)}`}
          >
            <div className="flex h-full w-full items-end">
              <div
                className="w-full rounded-t-md bg-leaf transition-[height] duration-300"
                style={{ height: `${height}%` }}
              />
            </div>
            <span className="mb-2 truncate text-[10px] text-mute sm:text-xs">
              {formatBucketDate(bucket.date, period)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function SummaryItem({ label, value, detail }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-b border-line py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {detail && <p className="mt-0.5 text-xs text-mute">{detail}</p>}
      </div>
      <p className="shrink-0 text-right text-sm font-semibold">{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const { token } = useAuth()
  const [period, setPeriod] = useState('daily')
  const [dashboard, setDashboard] = useState(null)
  const [requestState, setRequestState] = useState({
    identity: '',
    loading: true,
    error: '',
  })
  const [retryCount, setRetryCount] = useState(0)
  const requestIdentity = `${period}:${retryCount}`

  useEffect(() => {
    let active = true

    fetchAdminDashboard(token, period)
      .then((response) => {
        if (active) {
          setDashboard(response)
          setRequestState({ identity: requestIdentity, loading: false, error: '' })
        }
      })
      .catch((loadError) => {
        if (active) {
          setRequestState({
            identity: requestIdentity,
            loading: false,
            error: loadError.message || 'Unable to load dashboard data.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [period, requestIdentity, token])

  function retry() {
    setRetryCount((count) => count + 1)
  }

  const statistics = dashboard?.statistics
  const payments = dashboard?.payments
  const inventory = dashboard?.inventory
  const deliveries = dashboard?.deliveries
  const requestIsCurrent = requestState.identity === requestIdentity
  const loading = !requestIsCurrent || requestState.loading
  const error = requestIsCurrent ? requestState.error : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Overview</h2>
          <p className="mt-1 text-sm text-mute">Current order, payment, sales, and crate inventory totals.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <span className="text-mute">Sales period</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
              aria-label="Sales chart period"
            >
              {periods.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <Link to="/admin/orders" className="text-sm font-semibold text-leaf hover:underline">
            Manage orders
          </Link>
          <Link to="/admin/deliveries" className="text-sm font-semibold text-leaf hover:underline">
            Manage deliveries
          </Link>
        </div>
      </div>

      <DataState loading={loading} error={error} retry={retry}>
        {dashboard && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard label="Total products" value={statistics.totalProducts.toLocaleString('en-PH')} detail="Products in the catalog" icon="box" />
              <StatCard label="Available crates" value={statistics.totalAvailableCrates.toLocaleString('en-PH')} detail="Available crate inventory" icon="box" />
              <StatCard label="Pending orders" value={statistics.pendingOrders.toLocaleString('en-PH')} detail="Awaiting admin review" icon="clock" />
              <StatCard label="Approved orders" value={statistics.approvedOrders.toLocaleString('en-PH')} detail="Approved and not yet completed" icon="list" />
              <StatCard label="Completed orders" value={statistics.completedOrders.toLocaleString('en-PH')} detail="Orders marked completed" icon="truck" />
              <StatCard label="Total sales" value={formatPeso(statistics.totalSales)} detail="Stored totals of completed orders" icon="list" />
              <StatCard label="Deliveries scheduled today" value={deliveries.scheduledToday.toLocaleString('en-PH')} detail="Expected today and not yet delivered" icon="truck" />
              <StatCard label="Orders preparing" value={deliveries.preparing.toLocaleString('en-PH')} detail="Approved deliveries being prepared" icon="clock" />
              <StatCard label="Out for delivery" value={deliveries.outForDelivery.toLocaleString('en-PH')} detail="Approved orders currently on the way" icon="truck" />
              <StatCard label="Deliveries completed" value={deliveries.completed.toLocaleString('en-PH')} detail="Orders delivered and completed" icon="list" />
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <Card className="p-5 xl:col-span-2">
                <h2 className="text-lg font-semibold">Completed-order sales</h2>
                <p className="mt-1 text-xs text-mute">Sales use each order’s stored total price.</p>
                <SalesChart sales={dashboard.sales} period={period} />
              </Card>

              <Card className="p-5">
                <h2 className="text-lg font-semibold">Payment overview</h2>
                <div className="mt-2">
                  <SummaryItem label="GCash pending verification" value={payments.gcashPendingVerification.toLocaleString('en-PH')} detail="Not counted as paid" />
                  <SummaryItem label="COD unpaid" value={payments.codUnpaid.toLocaleString('en-PH')} />
                  <SummaryItem label="Paid orders" value={payments.paidOrders.toLocaleString('en-PH')} />
                  <SummaryItem label="Legacy payment details missing" value={payments.legacyUnrecorded.toLocaleString('en-PH')} />
                </div>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="p-5">
                <h2 className="text-lg font-semibold">Inventory overview</h2>
                <div className="mt-2">
                  <SummaryItem label="Available crates" value={inventory.availableCrates.toLocaleString('en-PH')} />
                  <SummaryItem label="Reserved crates" value={inventory.reservedCrates.toLocaleString('en-PH')} />
                  <SummaryItem label="Sold crates" value={inventory.soldCrates.toLocaleString('en-PH')} />
                  <SummaryItem label="Products with no available crates" value={inventory.productsWithNoAvailableCrates.toLocaleString('en-PH')} />
                </div>
                <Link to="/admin/products" className="mt-3 inline-block text-sm font-semibold text-leaf hover:underline">
                  Manage products
                </Link>
              </Card>

              <Card className="lg:col-span-2">
                <div className="flex items-center justify-between gap-3 p-5 pb-3">
                  <div>
                    <h2 className="text-lg font-semibold">Recent orders</h2>
                    <p className="mt-1 text-xs text-mute">Latest orders, including their payment status.</p>
                  </div>
                  <Link to="/admin/orders" className="shrink-0 text-sm font-semibold text-leaf hover:underline">
                    All orders
                  </Link>
                </div>
                {dashboard.recentOrders.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-sm">
                      <thead>
                        <tr className="border-y border-line bg-surface text-left text-xs text-mute">
                          {['Order', 'Customer', 'Date', 'Total', 'Order status', 'Payment'].map((heading) => (
                            <th key={heading} className="whitespace-nowrap px-4 py-2.5 font-medium">{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.recentOrders.map((order) => (
                          <tr key={order.id} className="border-b border-line last:border-0">
                            <td className="whitespace-nowrap px-4 py-3 font-semibold">#{order.id}</td>
                            <td className="px-4 py-3">{order.customerName || 'Customer unavailable'}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-mute">{formatDate(order.orderDate)}</td>
                            <td className="whitespace-nowrap px-4 py-3 font-medium">{formatPeso(order.totalPrice)}</td>
                            <td className="px-4 py-3"><StatusBadge value={order.status} /></td>
                            <td className="px-4 py-3"><StatusBadge value={order.paymentStatus} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t border-line px-5 py-10 text-center text-sm text-mute">No orders have been placed yet.</p>
                )}
              </Card>
            </div>
          </>
        )}
      </DataState>
    </div>
  )
}
