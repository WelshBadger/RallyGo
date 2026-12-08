import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import SeasonPage from './pages/SeasonPage'
import AddRallyPage from './pages/AddRallyPage'
import ImportPdfPage from './pages/ImportPdfPage'
import LoginPage from './pages/LoginPage'
import SharePage from './pages/SharePage'
import SharedSeasonPage from './pages/SharedSeasonPage'

function Private({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-dvh flex items-center justify-center text-carbon/50">Loading…</div>
  if (!user) return <Navigate to="/login" replace state={{ returnTo: location.pathname }} />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Private><SeasonPage /></Private>} />
      <Route path="/add" element={<Private><AddRallyPage /></Private>} />
      <Route path="/import" element={<Private><ImportPdfPage /></Private>} />
      <Route path="/share" element={<Private><SharePage /></Private>} />
      <Route path="/s/:token" element={<SharedSeasonPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
