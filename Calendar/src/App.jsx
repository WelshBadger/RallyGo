import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import SeasonPage from './pages/SeasonPage'
import AddRallyPage from './pages/AddRallyPage'
import ImportPdfPage from './pages/ImportPdfPage'
import LoginPage from './pages/LoginPage'
import SharePage from './pages/SharePage'
import SharedSeasonPage from './pages/SharedSeasonPage'
import AccountPage from './pages/AccountPage'
import PrivacyPage from './pages/PrivacyPage'
import MyClubsPage from './pages/MyClubsPage'
import ClubAdminPage from './pages/ClubAdminPage'
import ClubCalendarPage from './pages/ClubCalendarPage'
import { initNative } from './lib/native'

function Private({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-dvh flex items-center justify-center text-carbon/50">Loading…</div>
  if (!user) return <Navigate to="/login" replace state={{ returnTo: location.pathname }} />
  return children
}

export default function App() {
  const navigate = useNavigate()
  useEffect(() => { initNative(navigate) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Private><SeasonPage /></Private>} />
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
