import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import BuyerDashboard from './pages/buyer/BuyerDashboard.jsx'
import BuyerLogin from './pages/auth/BuyerLogin.jsx'
import BuyerSignup from './pages/auth/BuyerSignup.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<BuyerLogin />} />
      <Route path="/signup" element={<BuyerSignup />} />
      <Route
        path="/buyer/dashboard"
        element={
          <ProtectedRoute role="CUSTOMER">
            <BuyerDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}


