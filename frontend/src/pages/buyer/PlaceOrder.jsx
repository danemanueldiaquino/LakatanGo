import { useEffect, useMemo, useState } from 'react'
import { fetchProducts } from '../../lib/products.js'

function formatPeso(value) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function Card({ children, className = '' }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>
}

function ProductCard({ product }) {
  const grade = product.gradeName
    || product.gradeCode
    || (product.gradeId != null ? `Grade ID ${product.gradeId}` : 'Grade not assigned')
  const minimumOrderQuantity = product.minimumOrderQuantity ?? 1

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{product.name}</h2>
          <p className="mt-1 text-sm text-mute">{product.description || 'Description not provided.'}</p>
        </div>
        <span className="shrink-0 rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-semibold text-leaf-deep">
          Available
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-mute">Product ID</dt>
          <dd className="mt-0.5 font-medium">{product.id}</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Grade</dt>
          <dd className="mt-0.5 font-medium">
            {grade}
            {product.gradeCode && product.gradeName && ` (${product.gradeCode})`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Price per kilogram</dt>
          <dd className="mt-0.5 font-display text-lg font-bold">
            {product.pricePerKilogram == null
              ? 'Price unavailable'
              : `${formatPeso(product.pricePerKilogram)}/kg`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Unit</dt>
          <dd className="mt-0.5 font-medium">{product.unit || 'Unit not specified'}</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Minimum order</dt>
          <dd className="mt-0.5 font-medium">{minimumOrderQuantity} crates</dd>
        </div>
        <div>
          <dt className="text-xs text-mute">Available stock</dt>
          <dd className="mt-0.5 font-medium">
            {product.availableStock ?? 'Stock count unavailable'}
            {product.availableStock != null && ' crates'}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-mute">Availability</dt>
          <dd className="mt-0.5 font-medium">
            {product.isAvailable ? 'Available' : 'Unavailable'}
          </dd>
        </div>
      </dl>
    </Card>
  )
}

export default function PlaceOrder({
  products,
  loading,
  error,
  onRetry,
  token,
}) {
  const [searchValue, setSearchValue] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedGradeId, setSelectedGradeId] = useState('all')
  const [filterResult, setFilterResult] = useState({ key: '', products: [], error: '' })
  const [retryCount, setRetryCount] = useState(0)

  const grades = useMemo(() => {
    const uniqueGrades = new Map()
    products.forEach((product) => {
      if (product.gradeId != null) {
        uniqueGrades.set(String(product.gradeId), {
          id: String(product.gradeId),
          label: product.gradeName || product.gradeCode || `Grade ID ${product.gradeId}`,
        })
      }
    })
    return [...uniqueGrades.values()].sort((first, second) =>
      first.label.localeCompare(second.label),
    )
  }, [products])

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchValue), 300)
    return () => clearTimeout(timeout)
  }, [searchValue])

  useEffect(() => {
    const searchTerm = debouncedSearch.trim()
    if (!searchTerm && selectedGradeId === 'all') return undefined

    const controller = new AbortController()
    let active = true
    const requestKey = `${searchTerm}\u0000${selectedGradeId}\u0000${retryCount}`

    const path = searchTerm
      ? `/api/products/search?${new URLSearchParams({ name: searchTerm })}`
      : `/api/products/grades/${encodeURIComponent(selectedGradeId)}`

    fetchProducts(path, token, { signal: controller.signal })
      .then((results) => {
        if (!active) return
        const matchingProducts = searchTerm && selectedGradeId !== 'all'
          ? results.filter((product) => String(product.gradeId) === selectedGradeId)
          : results
        setFilterResult({ key: requestKey, products: matchingProducts, error: '' })
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') {
          setFilterResult({
            key: requestKey,
            products: [],
            error: requestError.message || 'Unable to filter products.',
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [debouncedSearch, selectedGradeId, token, retryCount])

  const isDefaultCatalog = !debouncedSearch.trim() && selectedGradeId === 'all'
  const requestKey = `${debouncedSearch.trim()}\u0000${selectedGradeId}\u0000${retryCount}`
  const filterIsCurrent = filterResult.key === requestKey
  const visibleProducts = isDefaultCatalog
    ? products
    : filterIsCurrent
      ? filterResult.products
      : []
  const currentLoading = isDefaultCatalog ? loading : !filterIsCurrent
  const currentError = isDefaultCatalog ? error : filterIsCurrent ? filterResult.error : ''

  function retryCurrentRequest() {
    if (isDefaultCatalog) {
      onRetry()
    } else {
      setRetryCount((count) => count + 1)
    }
  }

  let emptyMessage = 'No products are currently available.'
  if (debouncedSearch.trim() && selectedGradeId !== 'all') {
    emptyMessage = 'No products match this search and grade.'
  } else if (debouncedSearch.trim()) {
    emptyMessage = 'No products match your search.'
  } else if (selectedGradeId !== 'all') {
    emptyMessage = 'No available products match this grade.'
  }

  return (
    <div className="space-y-5">
      <Card className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.6fr)] sm:items-end">
        <div>
          <label htmlFor="product-search" className="mb-1.5 block text-sm font-medium">
            Search products
          </label>
          <input
            id="product-search"
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search by product name"
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
          />
        </div>
        <div>
          <label htmlFor="product-grade" className="mb-1.5 block text-sm font-medium">
            Filter by grade
          </label>
          <select
            id="product-grade"
            value={selectedGradeId}
            onChange={(event) => setSelectedGradeId(event.target.value)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="all">All grades</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>{grade.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {currentLoading && (
        <p role="status" className="rounded-xl border border-line bg-white p-8 text-center text-sm text-mute">
          Loading available products...
        </p>
      )}
      {!currentLoading && currentError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p role="alert">{currentError}</p>
          <button type="button" onClick={retryCurrentRequest} className="mt-3 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {!currentLoading && !currentError && visibleProducts.length > 0 && (
        <>
          <p className="text-sm text-mute">
            {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
      {!currentLoading && !currentError && visibleProducts.length === 0 && (
        <p className="rounded-xl border border-line bg-white p-8 text-center text-sm text-mute">
          {emptyMessage}
        </p>
      )}
    </div>
  )
}
