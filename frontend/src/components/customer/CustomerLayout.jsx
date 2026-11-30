import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import PageTransition from '../PageTransition.jsx'
import CustomerWorkspace from './CustomerWorkspace.jsx'

export default function CustomerLayout() {
  const { user, token, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [section, setSection] = useState('dashboard')
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const currentSection = location.pathname === '/buyer/profile' ? 'profile' : section

  function navigateToSection(nextSection, orderId = null) {
    setSection(nextSection)
    setSelectedOrderId(orderId)
    if (location.pathname === '/buyer/profile') {
      navigate('/buyer/dashboard')
    }
  }

  function navigateToOrder(orderId) {
    navigateToSection('orders', orderId)
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <CustomerWorkspace
      section={currentSection}
      user={user}
      token={token}
      onNavigate={navigateToSection}
      onOrderNavigate={navigateToOrder}
      onLogout={handleLogout}
    >
      <PageTransition
        transitionKey={location.pathname}
        outletContext={{ section, onNavigate: navigateToSection, selectedOrderId }}
      />
    </CustomerWorkspace>
  )
}
