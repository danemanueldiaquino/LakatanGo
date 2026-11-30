import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import PageTransition from '../PageTransition.jsx'
import CustomerWorkspace from './CustomerWorkspace.jsx'

export default function CustomerLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [section, setSection] = useState('dashboard')
  const currentSection = location.pathname === '/buyer/profile' ? 'profile' : section

  function navigateToSection(nextSection) {
    setSection(nextSection)
    if (location.pathname === '/buyer/profile') {
      navigate('/buyer/dashboard')
    }
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <CustomerWorkspace
      section={currentSection}
      user={user}
      onNavigate={navigateToSection}
      onLogout={handleLogout}
    >
      <PageTransition
        transitionKey={location.pathname}
        outletContext={{ section, onNavigate: navigateToSection }}
      />
    </CustomerWorkspace>
  )
}
