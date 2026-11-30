import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import PageTransition from '../../components/PageTransition.jsx'
import { fetchProducts } from '../../lib/products.js'
import DashboardOverview from './DashboardOverview.jsx'
import MyOrders from './MyOrders.jsx'
import PlaceOrder from './PlaceOrder.jsx'

export default function BuyerDashboard() {
  const { token } = useAuth()
  const { section, onNavigate, selectedOrderId } = useOutletContext()
  const [products, setProducts] = useState([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const catalogRequest = useRef(null)

  useEffect(() => {
    let active = true

    const request = catalogRequest.current || fetchProducts('/api/products', token)
    catalogRequest.current = request

    request
      .then((availableProducts) => {
        if (active) setProducts(availableProducts)
      })
      .catch((error) => {
        if (active) setCatalogError(error.message || 'Unable to load products.')
      })
      .finally(() => {
        if (catalogRequest.current === request) catalogRequest.current = null
        if (active) setCatalogLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, retryCount])

  function retryCatalog() {
    setCatalogLoading(true)
    setCatalogError('')
    setRetryCount((count) => count + 1)
  }

  let content
  if (section === 'place-order') {
    content = (
      <PlaceOrder
        products={products}
        loading={catalogLoading}
        error={catalogError}
        onRetry={retryCatalog}
        token={token}
      />
    )
  } else if (section === 'orders') {
    content = <MyOrders selectedOrderId={selectedOrderId} />
  } else {
    content = (
      <DashboardOverview
        products={products}
        loading={catalogLoading}
        error={catalogError}
        onRetry={retryCatalog}
        onViewCatalog={() => onNavigate('place-order')}
        onViewOrders={() => onNavigate('orders')}
      />
    )
  }

  return <PageTransition transitionKey={section}>{content}</PageTransition>
}
