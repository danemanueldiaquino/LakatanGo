import { Link, useOutletContext } from 'react-router-dom'
import AdminIcon from '../../components/admin/AdminIcon.jsx'

function Card({ children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-white ${className}`}>
      {children}
    </section>
  )
}

function GradeBadge({ grade, index = 0 }) {
  const styles = [
    'bg-gold-soft text-turn',
    'bg-leaf-soft text-leaf-deep',
    'bg-slate-100 text-mute',
  ]

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[index % styles.length]}`}>
      {grade}
    </span>
  )
}

function StatCard({ label, value, detail, icon }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-mute">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-soft text-turn">
          <AdminIcon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs font-medium text-leaf">{detail}</p>
    </Card>
  )
}

function DataState({ loading, error, retry, children }) {
  if (loading) {
    return <p role="status" className="p-5 text-sm text-mute">Loading admin data...</p>
  }

  if (error) {
    return (
      <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p role="alert">{error}</p>
        <button type="button" onClick={retry} className="mt-2 font-semibold underline">
          Retry
        </button>
      </div>
    )
  }

  return children
}

export default function Dashboard() {
  const { products, grades, loading, error, retry } = useOutletContext()
  const totalCrates = products.reduce(
    (total, product) => total + product.availableCrateCount,
    0,
  )
  const inventoryKnown = products.every((product) => Number.isInteger(product.availableCrateCount))
  const stockByGrade = grades.map((grade, index) => {
    const gradeProducts = products.filter((product) => product.gradeId === grade.id)
    const gradeStockKnown = gradeProducts.every((product) => Number.isInteger(product.availableCrateCount))

    return {
      id: grade.id,
      name: grade.name,
      index,
      crates: gradeStockKnown
        ? gradeProducts.reduce((total, product) => total + product.availableCrateCount, 0)
        : null,
      productCount: gradeProducts.length,
    }
  })
  const maximumStock = Math.max(...stockByGrade.map(({ crates }) => crates || 0), 1)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="New Orders" value="—" detail="Order API unavailable" icon="list" />
        <StatCard label="To Deliver" value="—" detail="Order API unavailable" icon="truck" />
        <StatCard label="Awaiting Payment" value="—" detail="Payment data unavailable" icon="clock" />
        <StatCard
          label="Crates in Stock"
          value={loading || error || !inventoryKnown ? '—' : totalCrates.toLocaleString('en-PH')}
          detail="Available crate inventory"
          icon="box"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today’s stock</h2>
            <Link to="/admin/products" className="text-sm font-semibold text-leaf hover:underline">
              Products
            </Link>
          </div>
          <DataState loading={loading} error={error} retry={retry}>
            {stockByGrade.length ? (
              <div className="mt-4 space-y-4">
                {stockByGrade.map((grade) => (
                  <div key={grade.id}>
                    <div className="flex items-center justify-between gap-2">
                      <GradeBadge grade={grade.name} index={grade.index} />
                      <span className="text-sm font-semibold">
                        {grade.crates == null ? '—' : `${grade.crates.toLocaleString('en-PH')} crates`}
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-line">
                      <div
                        className={`h-2 rounded-full ${grade.index % 3 === 0 ? 'bg-gold' : grade.index % 3 === 1 ? 'bg-leaf' : 'bg-slate-400'}`}
                        style={{ width: `${((grade.crates || 0) / maximumStock) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-mute">
                      {grade.productCount} {grade.productCount === 1 ? 'product' : 'products'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-mute">No product grades are available.</p>
            )}
          </DataState>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="text-lg font-semibold">Orders to handle</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-leaf hover:underline">
              Manage orders
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-y border-line bg-surface text-left text-xs text-mute">
                  {['Buyer', 'Order', 'Total', 'Status'].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-5 py-2.5 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
            </table>
          </div>
          <div className="border-t border-line px-5 py-8 text-center">
            <p className="text-sm font-semibold text-ink">Order management is not available yet</p>
            <p className="mt-1 text-sm text-mute">
              No order endpoint is implemented, so this dashboard does not show sample orders.
            </p>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/admin/products"
          className="inline-flex items-center justify-center rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep"
        >
          Manage Products
        </Link>
        <Link
          to="/admin/orders"
          className="inline-flex items-center justify-center rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface"
        >
          Manage Orders
        </Link>
      </div>
    </div>
  )
}
