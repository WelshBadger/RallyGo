import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import SeasonPage from './pages/SeasonPage'
import AddRallyPage from './pages/AddRallyPage'
import ImportPdfPage from './pages/ImportPdfPage'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import { supabase } from './lib/supabase'
import SharePage from './pages/SharePage'
import SharedSeasonPage from './pages/SharedSeasonPage'
import AccountPage from './pages/AccountPage'
import PrivacyPage from './pages/PrivacyPage'
import MyClubsPage from './pages/MyClubsPage'
import ClubAdminPage from './pages/ClubAdminPage'
import ClubCalendarPage from './pages/ClubCalendarPage'
import HomePage from './pages/HomePage'
import ClubsPage from './pages/ClubsPage'
import { initNative, isNative } from './lib/native'

function Private({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-dvh flex items-center justify-center text-carbon/50">Loading…</div>
  if (!user) return <Navigate to="/login" replace state={{ returnTo: location.pathname }} />
  return children
}

// "/" on the website: signed-in competitors land on their season; everyone else
// sees the public page explaining how it works. The phone app has no public page.
function Home() {
  const { user, loading } = useAuth()
  if (isNative) return <Private><SeasonPage /></Private>
  if (loading) return <div className="min-h-dvh flex items-center justify-center text-carbon/50">Loading…</div>
  return user ? <SeasonPage /> : <HomePage />
}

export default function App() {
  const navigate = useNavigate()
  useEffect(() => { initNative(navigate) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // A password reset link that lands on any page still opens the new-password screen
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') navigate('/reset-password', { replace: true })
    })
    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<HomePage />} />
      <Route path="/clubs" element={<ClubsPage />} />
      <Route path="/championships" element={<ClubsPage />} />
      <Route path="/add" element={<Private><AddRallyPage /></Private>} />
      <Route path="/import" element={<Private><ImportPdfPage /></Private>} />
      <Route path="/share" element={<Private><SharePage /></Private>} />
      <Route path="/account" element={<Private><AccountPage /></Private>} />
      <Route path="/delete-account" element={<Private><AccountPage /></Private>} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/s/:token" element={<SharedSeasonPage />} />
      <Route path="/club" element={<Private><MyClubsPage /></Private>} />
      <Route path="/club/:id" element={<Private><ClubAdminPage /></Private>} />
      <Route path="/c/:token" element={<ClubCalendarPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
