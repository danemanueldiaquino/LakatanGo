import { useMemo, useState } from 'react'
import { GradeBadge, OrderStatusBadge, PaymentBadge } from '../../components/customer/OrderBadges.jsx'
import { MOCK_CRATE_WEIGHT_KG, MOCK_ORDERS } from '../../data/customerWorkspaceMockData.js'

const ORDER_FILTERS = [
  ['all', 'All Orders'],
  ['pending', 'Pending Payment/Approval'],
  ['confirmed', 'Confirmed & Packing'],
  ['transit', 'In Transit'],
  ['done', 'Completed'],
]

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH')}`
}

function OrderCard({ order }) {
  return (
    <article className="rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-bold">#{order.id}</p>
          <p className="text-sm text-mute">Placed {order.date}</p>
          <p className="mt-1 text-sm text-mute">Supplier: {order.supplier}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-display text-2xl font-bold">{formatPeso(order.total)}</p>
          <div className="mt-1 flex flex-wrap gap-2 sm:justify-end">
            <OrderStatusBadge status={order.status} />
            <PaymentBadge order={order} />
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm">
        <span className="font-semibold">
          {order.crates} crates / {order.crates * MOCK_CRATE_WEIGHT_KG} kg
        </span>
        <span className="text-mute"> · </span>
        <GradeBadge grade={order.grade} />
        <span className="text-mute"> Lakatan</span>
      </p>
    </article>
  )
}

export default function MyOrders() {
  const [filter, setFilter] = useState('all')
  const orders = useMemo(
    () => MOCK_ORDERS.filter((order) => filter === 'all' || order.status === filter),
    [filter],
  )

  return (
    <div className="space-y-5">
      <p className="rounded-lg border border-gold/40 bg-gold-soft/60 px-4 py-3 text-sm text-ink">
        Preview with temporary sample orders. These records are not retrieved from a live backend.
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders">
        {ORDER_FILTERS.map(([id, label]) => {
          const count = id === 'all'
            ? MOCK_ORDERS.length
            : MOCK_ORDERS.filter((order) => order.status === id).length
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
      {orders.map((order) => <OrderCard key={order.id} order={order} />)}
      {!orders.length && (
        <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-mute">
          No sample orders in this view.
        </div>
      )}
    </div>
  )
}
