const GRADE_STYLES = {
  'Grade A': 'bg-gold-soft text-turn',
  'Grade B': 'bg-leaf-soft text-leaf-deep',
  'Grade C': 'bg-slate-100 text-mute',
}

const ORDER_STATUS = {
  pending: ['Pending Payment', 'bg-orange-100 text-ripe'],
  confirmed: ['Confirmed & Packing', 'bg-slate-100 text-ink'],
  transit: ['In Transit', 'bg-gold-soft text-turn'],
  done: ['Delivered', 'bg-leaf-soft text-leaf-deep'],
}

export function GradeBadge({ grade, short = false }) {
  const label = short
    ? grade
    : {
        'Grade A': 'Grade A · Extra Large',
        'Grade B': 'Grade B · Large',
        'Grade C': 'Grade C · Medium',
      }[grade]

  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${GRADE_STYLES[grade]}`}
    >
      {label}
    </span>
  )
}

export function OrderStatusBadge({ status }) {
  const [label, styles] = ORDER_STATUS[status]

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  )
}

export function PaymentBadge({ order }) {
  const payment = {
    cod: ['COD — Pay on Delivery', 'bg-gold-soft text-turn'],
    'gcash-unpaid': ['GCash — Awaiting payment', 'bg-orange-100 text-ripe'],
    'gcash-paid': [
      `GCash — Paid · Ref #${order.paymentReference}`,
      'bg-leaf-soft text-leaf-deep',
    ],
  }[order.payment]

  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${payment[1]}`}>
      {payment[0]}
    </span>
  )
}
