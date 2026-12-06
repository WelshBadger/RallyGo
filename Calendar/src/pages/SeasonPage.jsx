import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { cachedMyRallies, loadMyRallies, splitSeason } from '../lib/rallies'
import NextRallyCard from '../components/NextRallyCard'
import RallyRow from '../components/RallyRow'
import MonthGrid from '../components/MonthGrid'
import { Plus } from '../components/Icons'

// Home screen. Opens straight onto the competitor's season with the next
// rally pinned at the top, so the calendar is always the first thing in view.
export default function SeasonPage() {
  const { user, signOut } = useAuth()
  const cached = useMemo(() => cachedMyRallies(user.id), [user.id])
  const [rallies, setRallies] = useState(cached?.rallies || [])
  const [loading, setLoading] = useState(!cached)
  const [offline, setOffline] = useState(false)
  const [view, setView] = useState(() => localStorage.getItem('seasonView') || 'list')
  const [showPast, setShowPast] = useState(false)

  useEffect(() => {
    let live = true
    loadMyRallies(user.id)
      .then(({ rallies }) => { if (live) { setRallies(rallies); setOffline(false) } })
      .catch(() => { if (live) setOffline(true) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [user.id])

  useEffect(() => { localStorage.setItem('seasonView', view) }, [view])

  const { upcoming, past, next } = useMemo(() => splitSeason(rallies), [rallies])
  const rest = upcoming.filter(r => r !== next)

  return (
    <div className="min-h-dvh pb-28">
      <header className="hero">
        <div className="flex items-center justify-between mb-5">
          <span className="display text-2xl">My rallies</span>
          <div className="flex gap-2">
            <Link to="/share" className="text-sm font-bold bg-carbon text-orange rounded-full px-3 py-1.5">Share</Link>
            <button onClick={signOut} className="text-sm font-bold bg-carbon/10 rounded-full px-3 py-1.5">Sign out</button>
          </div>
        </div>
        {loading ? <div className="h-40 rounded-2xl bg-carbon/10 animate-pulse" /> : <NextRallyCard rally={next} />}
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4">
        {offline && (
          <p className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2 mb-4">
            You're offline. Showing your rallies from the last time you had signal.
          </p>
        )}

        <div className="flex items-center justify-between mb-4">
          <h2 className="display text-3xl">Season</h2>
          <div className="flex bg-stone-200 rounded-full p-1 text-sm font-bold">
            {['list', 'month'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3.5 py-1.5 rounded-full ${view === v ? 'bg-white shadow-sm' : 'text-stone-500'}`}>
                {v === 'list' ? 'List' : 'Month'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-28 bg-white rounded-2xl animate-pulse" />)}</div>
        ) : view === 'month' ? (
          <MonthGrid rallies={rallies} />
        ) : (
          <>
            {rest.length === 0 && !next && (
              <p className="text-stone-500 text-sm py-4">No upcoming rallies. Tap + to add one.</p>
            )}
            <div className="space-y-3">
              {rest.map(r => <RallyRow key={r.key} rally={r} />)}
            </div>

            {past.length > 0 && (
              <div className="mt-8">
                <button onClick={() => setShowPast(s => !s)} className="text-sm font-bold text-stone-500 mb-3">
                  {showPast ? 'Hide' : 'Show'} past rallies ({past.length})
                </button>
                {showPast && <div className="space-y-3">{past.map(r => <RallyRow key={r.key} rally={r} past />)}</div>}
              </div>
            )}
          </>
        )}
      </main>

      <Link to="/add" aria-label="Add a rally"
        className="fixed right-5 bottom-[calc(20px+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-carbon text-orange flex items-center justify-center shadow-lg active:scale-95 transition-transform">
        <Plus />
      </Link>
    </div>
  )
}
