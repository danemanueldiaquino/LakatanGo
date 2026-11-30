import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import CustomerWorkspace from '../../components/customer/CustomerWorkspace.jsx'
import { fetchProducts } from '../../lib/products.js'
import DashboardOverview from './DashboardOverview.jsx'
import MyOrders from './MyOrders.jsx'
import PlaceOrder from './PlaceOrder.jsx'

export default function BuyerDashboard() {
  const { token, user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [section, setSection] = useState(location.state?.section || 'dashboard')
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

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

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
    content = <MyOrders />
  } else {
    content = (
      <DashboardOverview
        products={products}
        loading={catalogLoading}
        error={catalogError}
        onRetry={retryCatalog}
        onViewCatalog={() => setSection('place-order')}
        onViewOrders={() => setSection('orders')}
      />
    )
  }

  return (
    <CustomerWorkspace
      section={section}
      user={user}
      onNavigate={setSection}
      onLogout={handleLogout}
    >
      {content}
    </CustomerWorkspace>
  )
}
