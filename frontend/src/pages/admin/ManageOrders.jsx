const statusTabs = [
  { label: 'All', status: 'all' },
  { label: 'Pending', status: 'PENDING' },
  { label: 'Approved', status: 'APPROVED' },
  { label: 'Rejected', status: 'REJECTED' },
  { label: 'Completed', status: 'COMPLETED' },
]

export default function ManageOrders() {
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-mute">
        Order records, buyer details, and order totals will appear here when an admin order endpoint is available.
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {statusTabs.map(({ label, status }) => (
          <button
            key={status}
            type="button"
            disabled
            aria-disabled="true"
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${
              status === 'all'
                ? 'border-gold bg-gold text-ink'
                : 'border-line bg-white text-mute'
            } disabled:cursor-not-allowed`}
          >
            {label} (—)
          </button>
        ))}
      </div>
      <section className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-left text-xs text-mute">
                {['Order ID / Date', 'Buyer', 'Contact', 'Ordered products', 'Total', 'Payment', 'Status'].map((heading) => (
                  <th key={heading} className="whitespace-nowrap px-5 py-2.5 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
          </table>
        </div>
        <div className="border-t border-line px-5 py-12 text-center">
          <h2 className="font-display text-lg font-bold">Order management needs backend support</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-mute">
            The backend currently has order entities but no admin order API. No order records or status changes are shown here. Payment details and verification are also unavailable.
          </p>
          <p className="mt-2 text-xs text-mute">
            Status filters reflect the backend model: PENDING, APPROVED, REJECTED, and COMPLETED. They are inactive until orders can be loaded.
          </p>
        </div>
      </section>
    </div>
  )
}
