import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import CustomerLayout from './components/customer/CustomerLayout.jsx'
import PageTransition from './components/PageTransition.jsx'
import BuyerDashboard from './pages/buyer/BuyerDashboard.jsx'
import BuyerProfile from './pages/buyer/BuyerProfile.jsx'
import BuyerLogin from './pages/auth/BuyerLogin.jsx'
import AdminLogin from './pages/auth/AdminLogin.jsx'
import BuyerSignup from './pages/auth/BuyerSignup.jsx'
import AdminSignup from './pages/auth/AdminSignup.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import AdminLayout from './components/admin/AdminLayout.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import ManageOrders from './pages/admin/ManageOrders.jsx'
import ManageDeliveries from './pages/admin/ManageDeliveries.jsx'
import ManageProducts from './pages/admin/ManageProducts.jsx'
import LandingPage from './pages/LandingPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<PageTransition />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<BuyerLogin />} />
        <Route path="/signup" element={<BuyerSignup />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/signup" element={<AdminSignup />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Route>
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        }
      >
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<BuyerProfile admin />} />
          <Route path="products" element={<ManageProducts />} />
          <Route path="orders" element={<ManageOrders />} />
          <Route path="deliveries" element={<ManageDeliveries />} />
        </Route>
      </Route>
      <Route
        path="/buyer"
        element={
          <ProtectedRoute role="CUSTOMER">
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="dashboard" element={<BuyerDashboard />} />
        <Route path="profile" element={<BuyerProfile />} />
      </Route>
    </Routes>
  )
}


