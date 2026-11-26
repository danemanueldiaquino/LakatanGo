export const MOCK_FARM_STOCK = [
  {
    id: 1,
    name: 'Premium Extra Large',
    description: 'Fingers 20 cm and up, blemish-free',
    grade: 'Grade A',
    pricePerKg: 66,
    stockCrates: 90,
    minimumCrates: 5,
    deliveryWindow: '24–36 hrs',
  },
  {
    id: 2,
    name: 'Standard Large',
    description: 'Fingers 17–20 cm, minor marks',
    grade: 'Grade B',
    pricePerKg: 58,
    stockCrates: 150,
    minimumCrates: 5,
    deliveryWindow: '24–36 hrs',
  },
  {
    id: 3,
    name: 'Economy Medium',
    description: 'Fingers 14–17 cm, visible marks',
    grade: 'Grade C',
    pricePerKg: 48,
    stockCrates: 85,
    minimumCrates: 8,
    deliveryWindow: '24–36 hrs',
  },
]

export const MOCK_ORDERS = [
  {
    id: 'LKG-2026-0842',
    date: 'Nov 17, 2026',
    supplier: 'Davao Highland Growers',
    crates: 20,
    grade: 'Grade A',
    total: 33700,
    payment: 'gcash-unpaid',
    status: 'pending',
  },
  {
    id: 'LKG-2026-0841',
    date: 'Nov 16, 2026',
    supplier: 'Compostela Valley Farms',
    crates: 10,
    grade: 'Grade B',
    total: 14850,
    payment: 'cod',
    status: 'transit',
  },
  {
    id: 'LKG-2026-0839',
    date: 'Nov 15, 2026',
    supplier: 'Bukidnon Agri-Coop',
    crates: 15,
    grade: 'Grade A',
    total: 25275,
    payment: 'gcash-paid',
    paymentReference: '4821093755261',
    status: 'transit',
  },
  {
    id: 'LKG-2026-0836',
    date: 'Nov 14, 2026',
    supplier: 'Mabini Growers Coop',
    crates: 12,
    grade: 'Grade B',
    total: 17820,
    payment: 'cod',
    status: 'confirmed',
  },
  {
    id: 'LKG-2026-0833',
    date: 'Nov 13, 2026',
    supplier: 'Sto. Tomas Plantation',
    crates: 8,
    grade: 'Grade C',
    total: 9880,
    payment: 'gcash-unpaid',
    status: 'pending',
  },
  {
    id: 'LKG-2026-0828',
    date: 'Nov 10, 2026',
    supplier: 'Carmen Lakatan Farm',
    crates: 5,
    grade: 'Grade B',
    total: 7425,
    payment: 'gcash-paid',
    paymentReference: '4821093712044',
    status: 'done',
  },
]

export const MOCK_CRATE_WEIGHT_KG = 25
export const MOCK_LOGISTICS_FEE_PER_CRATE = 35

export function calculateOrderTotals(stock, quantities) {
  const items = stock.filter((item) => quantities[item.id] > 0)
  const crateCount = items.reduce(
    (total, item) => total + quantities[item.id],
    0,
  )
  const subtotal = items.reduce(
    (total, item) =>
      total + quantities[item.id] * MOCK_CRATE_WEIGHT_KG * item.pricePerKg,
    0,
  )
  const logisticsFee = crateCount * MOCK_LOGISTICS_FEE_PER_CRATE

  return {
    items,
    crateCount,
    subtotal,
    logisticsFee,
    total: subtotal + logisticsFee,
  }
}
