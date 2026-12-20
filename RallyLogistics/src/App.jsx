import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import RallySelectPage from './pages/RallySelectPage'
import PackPage from './pages/PackPage'
import SharedPackPage from './pages/SharedPackPage'
import GuestJoinPage from './pages/GuestJoinPage'
import AccountPage from './pages/AccountPage'
import SubscriptionPage from './pages/SubscriptionPage'
import NotFoundPage from './pages/NotFoundPage'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-6 h-6 border-2 border-white/10 border-t-rl-accent rounded-full animate-spin" /></div>
  return user ? children : <Navigate to="/login" state={{ returnTo: location.pathname }} replace />
}

export default function App() {
  const navigate = useNavigate()
  // A password reset link that lands on any page still opens the new-password screen
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') navigate('/reset-password', { replace: true })
    })
    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/shared/:shareCode" element={<SharedPackPage />} />
        <Route path="/join/:shareCode" element={<GuestJoinPage />} />
        <Route path="/" element={<RallySelectPage />} />
        <Route path="/pack/team/:teamPackId" element={<PrivateRoute><PackPage /></PrivateRoute>} />
        <Route path="/pack/custom/:packId" element={<PrivateRoute><PackPage /></PrivateRoute>} />
        <Route path="/pack/cal/:calId" element={<PrivateRoute><PackPage /></PrivateRoute>} />
        <Route path="/pack/:rallyId" element={<PrivateRoute><PackPage /></PrivateRoute>} />
        <Route path="/account" element={<PrivateRoute><AccountPage /></PrivateRoute>} />
        <Route path="/subscription" element={<PrivateRoute><SubscriptionPage /></PrivateRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
