import { MOCK_ORDERS } from '../../data/customerWorkspaceMockData.js'
import { Icon } from '../../components/customer/CustomerWorkspace.jsx'
import { GradeBadge, OrderStatusBadge } from '../../components/customer/OrderBadges.jsx'

function Card({ children, className = '' }) {
  return (
    <section className={`rounded-xl border border-line bg-white ${className}`}>
      {children}
    </section>
  )
}

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH')}`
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

function RecentOrdersTable({ onViewAll }) {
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-y border-line bg-surface text-left text-xs text-mute">
              {['Order ID', 'Ordered on', 'Quantity', 'Grade', 'Total', 'Payment', 'Status', ''].map(
                (heading) => (
                  <th key={heading} className="px-5 py-2.5 font-medium">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {MOCK_ORDERS.slice(0, 5).map((order) => (
              <tr key={order.id} className="border-b border-line last:border-0">
                <td className="whitespace-nowrap px-5 py-3 font-semibold">#{order.id}</td>
                <td className="whitespace-nowrap px-5">{order.date}</td>
                <td className="whitespace-nowrap px-5">
                  {order.crates} crates
                </td>
                <td className="px-5"><GradeBadge grade={order.grade} short /></td>
                <td className="whitespace-nowrap px-5 font-semibold">{formatPeso(order.total)}</td>
                <td className="px-5">{order.payment === 'cod' ? 'COD' : 'GCash'}</td>
                <td className="px-5"><OrderStatusBadge status={order.status} /></td>
                <td className="px-5">
                  <button
                    type="button"
                    onClick={onViewAll}
                    className="whitespace-nowrap font-semibold text-leaf hover:underline"
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-gold/40 bg-gold-soft/60 px-4 py-3 text-sm text-ink">
        Order activity below uses sample data. Product availability and prices are loaded from the catalog.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard label="Active Orders" value="5" detail="2 in transit" icon="box" />
        <DashboardStatCard label="Volume This Month" value="45 crates" detail="Sample order data" icon="trend" />
        <DashboardStatCard label="Arriving Today" value="15 crates" detail="By 2:00 PM" icon="truck" />
        <DashboardStatCard label="Awaiting Payment" value="₱43,580" detail="2 orders to settle" icon="clock" />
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
      <RecentOrdersTable onViewAll={onViewOrders} />
    </div>
  )
}
