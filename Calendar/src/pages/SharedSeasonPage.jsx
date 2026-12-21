import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { loadShared, shareLinks } from '../lib/share'
import { splitSeason } from '../lib/rallies'
import { RALLYGO_URL } from '../lib/config'
import RallyRow from '../components/RallyRow'
import FilterBar from '../components/FilterBar'
import { BackLink } from '../components/Site'
import { EMPTY_FILTERS, activeCount, applyFilters, mergeChampionships } from '../lib/filters'

// Public, read-only view of someone's season from their share link.
export default function SharedSeasonPage() {
  const { token } = useParams()
  const [state, setState] = useState({ loading: true })

  useEffect(() => {
    loadShared(token)
      .then(data => setState({ data }))
      .catch(() => setState({ error: true }))
  }, [token])

  const rallies = useMemo(() => (state.data?.rallies || []).map(r => ({
    key: r.pack_id,
    name: r.name,
    date: r.date,
    end_date: r.end_date,
    location: r.location,
    surface: r.surface,
    cancelled: r.cancelled,
    championships: mergeChampionships(r.championships, r.series),
    driver: r.driver || null,
    entryStatus: r.entry_status || null,
    carNumber: r.car_number || null,
    club: r.club || null,
    infoUrl: r.rally_id ? `${RALLYGO_URL}/event/${r.rally_id}`
      : r.calendar_event_id ? `${RALLYGO_URL}/calendar/event/${r.calendar_event_id}` : null,
  })), [state.data])
  // Filters here are the viewer's own (e.g. a driver picking just their rallies) and aren't saved
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const filtered = useMemo(() => applyFilters(rallies, filters), [rallies, filters])
  const { upcoming, past } = useMemo(() => splitSeason(filtered), [filtered])
  const owner = state.data?.owner
  const links = shareLinks(token)

  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <div className="mb-4"><BackLink to="/">Back</BackLink></div>
        <span className="display text-4xl">{owner ? `${owner}'s rallies` : 'Rally season'}</span>
        <p className="text-sm mt-2">Shared from My Rally Calendar. Read only.</p>
        {state.data && (
          <div className="flex flex-wrap gap-2 mt-4">
            <a href={links.apple} className="pill-btn !py-2 !px-3.5 !text-sm bg-carbon text-orange">Add to Apple Calendar</a>
            <a href={links.google} target="_blank" rel="noreferrer" className="pill-btn !py-2 !px-3.5 !text-sm bg-white text-carbon">Add to Google Calendar</a>
          </div>
        )}
      </header>
      <main className="max-w-xl mx-auto px-4 mt-2">
        {state.loading && <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse" />)}</div>}
        {state.error && <p className="text-sm text-stone-500 py-4">Could not load this calendar. Check your signal and try again.</p>}
        {!state.loading && !state.error && !state.data && (
          <p className="text-sm text-stone-500 py-4">This link doesn't work any more. Ask for a new one.</p>
        )}
        {state.data && (
          <>
            <h2 className="display text-3xl mb-4">Coming up</h2>
            {rallies.length > 0 && (
              <FilterBar rallies={rallies} filters={filters} onChange={setFilters} shown={filtered.length} total={rallies.length} />
            )}
            {upcoming.length === 0 && <p className="text-stone-500 text-sm">{activeCount(filters) ? 'No upcoming rallies match these filters.' : 'No upcoming rallies yet.'}</p>}
            <div className="space-y-3">{upcoming.map(r => <RallyRow key={r.key} rally={r} />)}</div>
            {past.length > 0 && (
              <>
                <h2 className="display text-2xl mt-8 mb-3">Earlier this season</h2>
                <div className="space-y-3">{past.map(r => <RallyRow key={r.key} rally={r} past />)}</div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
