import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { cachedMyRallies, loadMyRallies, splitSeason } from '../lib/rallies'
import NextRallyCard from '../components/NextRallyCard'
import RallyRow from '../components/RallyRow'
import MonthGrid from '../components/MonthGrid'
import { Plus } from '../components/Icons'
import { BackLink } from '../components/Site'
import { RALLYGO_CHOICES, cameFromRallyGo } from '../lib/cameFrom'
import { isNative } from '../lib/native'
import FilterBar from '../components/FilterBar'
import EditRallySheet from '../components/EditRallySheet'
import { WHEN, activeCount, applyFilters, inWhen, loadFilters, loadWhen, saveFilters, saveWhen } from '../lib/filters'

// Home screen. Opens straight onto the competitor's season with the next
// rally pinned at the top, so the calendar is always the first thing in view.
export default function SeasonPage() {
  const { user } = useAuth()
  const cached = useMemo(() => cachedMyRallies(user.id), [user.id])
  const [rallies, setRallies] = useState(cached?.rallies || [])
  const [loading, setLoading] = useState(!cached)
  const [offline, setOffline] = useState(false)
  const [view, setView] = useState(() => localStorage.getItem('seasonView') || 'list')
  const [when, setWhen] = useState(loadWhen)
  const [filters, setFilters] = useState(loadFilters)
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    let live = true
    loadMyRallies(user.id)
      .then(({ rallies }) => { if (live) { setRallies(rallies); setOffline(false) } })
      .catch(() => { if (live) setOffline(true) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [user.id])

  useEffect(() => { localStorage.setItem('seasonView', view) }, [view])

  useEffect(() => { saveFilters(filters) }, [filters])
  useEffect(() => { saveWhen(when) }, [when])

  // The next rally stays pinned whatever the filters; they narrow the season below it.
  const { next } = useMemo(() => splitSeason(rallies), [rallies])
  // The list is limited to Upcoming / Past / All; the month view shows every month.
  const scoped = useMemo(() => (view === 'month' ? rallies : inWhen(rallies, when)), [rallies, when, view])
  const filtered = useMemo(() => applyFilters(scoped, filters), [scoped, filters])
  const { upcoming, past } = useMemo(() => splitSeason(filtered), [filtered])
  const filtering = activeCount(filters) > 0
  // Unfiltered, the next rally is only shown in the hero; filtered, list every match.
  const rest = filtering || when !== 'upcoming' ? upcoming : upcoming.filter(r => r !== next)

  const onSaved = (updated) => setRallies(rs => rs.map(r => (r.key === updated.key ? updated : r)))

  return (
    <div className="min-h-dvh pb-28">
      <header className="hero">
        {/* The phone app opens on this screen and has no home page above it */}
        {!isNative && (
          <div className="mb-4">
            {cameFromRallyGo ? <BackLink href={RALLYGO_CHOICES}>RallyGo</BackLink> : <BackLink to="/about">Home</BackLink>}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-5">
          <span className="display text-2xl">My rallies</span>
          <div className="flex gap-2">
            <Link to="/club" className="text-sm font-bold bg-carbon/10 rounded-full px-3 py-1.5">Clubs</Link>
            <Link to="/share" className="text-sm font-bold bg-carbon text-orange rounded-full px-3 py-1.5">Share</Link>
            <Link to="/account" className="text-sm font-bold bg-carbon/10 rounded-full px-3 py-1.5">Account</Link>
          </div>
        </div>
        {loading ? <div className="h-40 rounded-2xl bg-carbon/10 animate-pulse" /> : <NextRallyCard rally={next} onEdit={setEditing} />}
      </header>

      <main className="max-w-xl mx-auto px-4 mt-2">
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

        {!loading && rallies.length > 0 && (
          <>
            {view === 'list' && (
              <div className="flex bg-stone-200 rounded-full p-1 text-sm font-bold mb-3">
                {Object.entries(WHEN).map(([k, label]) => (
                  <button key={k} onClick={() => setWhen(k)}
                    className={`flex-1 px-2 py-2 rounded-full whitespace-nowrap ${when === k ? 'bg-white shadow-sm' : 'text-stone-500'}`}>
                    {label} <span className="opacity-50 font-semibold">{inWhen(rallies, k).length}</span>
                  </button>
                ))}
              </div>
            )}
            <FilterBar rallies={scoped} filters={filters} onChange={setFilters} shown={filtered.length} total={scoped.length} />
          </>
        )}

        {loading ? (
          <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-28 bg-white rounded-2xl animate-pulse" />)}</div>
        ) : view === 'month' ? (
          <MonthGrid rallies={filtered} onEdit={setEditing} />
        ) : (
          <>
            {when !== 'past' && (
              <>
                {when === 'all' && upcoming.length > 0 && <h3 className="label">Upcoming</h3>}
                {rest.length === 0 && (filtering
                  ? <p className="text-stone-500 text-sm py-4">No upcoming rallies match these filters.</p>
                  : !next && <p className="text-stone-500 text-sm py-4">No upcoming rallies. Tap + to add one.</p>)}
                <div className="space-y-3">
                  {rest.map(r => <RallyRow key={r.key} rally={r} onEdit={setEditing} />)}
                </div>
              </>
            )}

            {when !== 'upcoming' && (
              <div className={when === 'all' ? 'mt-8' : ''}>
                {when === 'all' && past.length > 0 && <h3 className="label">Past</h3>}
                {when === 'past' && past.length === 0 && (
                  <p className="text-stone-500 text-sm py-4">{filtering ? 'No past rallies match these filters.' : 'No past rallies yet.'}</p>
                )}
                <div className="space-y-3">{past.map(r => <RallyRow key={r.key} rally={r} past onEdit={setEditing} />)}</div>
              </div>
            )}
          </>
        )}
      </main>

      <EditRallySheet rally={editing} allRallies={rallies} onClose={() => setEditing(null)} onSaved={onSaved} />

      <Link to="/add" aria-label="Add a rally"
        className="fixed right-5 bottom-[calc(20px+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-carbon text-orange flex items-center justify-center shadow-lg active:scale-95 transition-transform">
        <Plus />
      </Link>
    </div>
  )
}
