import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import CustomerWorkspace from '../../components/customer/CustomerWorkspace.jsx'
import DashboardOverview from './DashboardOverview.jsx'
import MyOrders from './MyOrders.jsx'
import PlaceOrder from './PlaceOrder.jsx'

export default function BuyerDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [section, setSection] = useState('dashboard')

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  let content
  if (section === 'place-order') {
    content = <PlaceOrder />
  } else if (section === 'orders') {
    content = <MyOrders />
  } else {
    content = <DashboardOverview onViewOrders={() => setSection('orders')} />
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
