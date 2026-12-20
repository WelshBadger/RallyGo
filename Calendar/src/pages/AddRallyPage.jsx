import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { addFromCalendar, addOwnRally, loadMyRallies } from '../lib/rallies'
import { formatRange, todayISO } from '../lib/dates'
import { surfaceDot } from '../lib/surface'
import { Chevron } from '../components/Icons'

// Two ways onto the calendar: pick a RallyGo event, or add your own
// (club events, tests, anything not on the RallyGo calendar).
export default function AddRallyPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('calendar')
  const [events, setEvents] = useState([])
  const [mine, setMine] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(null)
  const [form, setForm] = useState({ name: '', date: '', end_date: '', location: '' })

  useEffect(() => {
    loadMyRallies(user.id)
      .then(({ events, rallies }) => { setEvents(events); setMine(rallies) })
      .catch(() => toast.error('Could not load the calendar. Check your signal.'))
      .finally(() => setLoading(false))
  }, [user.id])

  const already = (ev) => mine.some(r =>
    !r.shared && ((ev.rally_id && r.rallyId === ev.rally_id) || r.calendarEventId === ev.id))

  const list = useMemo(() => {
    const today = todayISO()
    const q = search.trim().toLowerCase()
    return events
      .filter(e => (e.end_date || e.date) >= today && e.status !== 'cancelled')
      .filter(e => !q || [e.name, e.location, ...(e.series || [])].some(v => v?.toLowerCase().includes(q)))
  }, [events, search])

  async function pick(ev) {
    setBusy(ev.id)
    try {
      await addFromCalendar(user.id, ev)
      toast.success(`${ev.name} added`)
      navigate('/')
    } catch (err) {
      toast.error(err.message || 'Could not add that rally')
      setBusy(null)
    }
  }

  async function saveOwn(e) {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Give your rally a name'); return }
    if (form.end_date && form.date && form.end_date < form.date) { toast.error('The end date is before the start date'); return }
    setBusy('own')
    try {
      await addOwnRally(user.id, form)
      toast.success(`${form.name.trim()} added`)
      navigate('/')
    } catch (err) {
      toast.error(err.message || 'Could not add your rally')
      setBusy(null)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="min-h-dvh pb-10">
      <header className="hero">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-bold bg-carbon/10 rounded-full pl-2 pr-3 py-1.5">
          <Chevron dir="left" /> My rallies
        </Link>
        <h1 className="display text-[clamp(2.6rem,13vw,4rem)] mt-4">Add a rally</h1>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4">
        <Link to="/import" className="flex items-center gap-3 bg-carbon text-white rounded-2xl p-4 mb-4">
          <span className="w-10 h-10 rounded-xl bg-orange text-carbon font-extrabold text-[10px] leading-tight text-center flex items-center justify-center flex-shrink-0">FIND</span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold leading-snug">Find a championship or rally</span>
            <span className="block text-sm text-white/60">Search by name and year, or upload the calendar, then pick your rounds</span>
          </span>
          <Chevron />
        </Link>

        <div className="flex bg-stone-200 rounded-full p-1 text-sm font-bold mb-5">
          {[['calendar', 'From the calendar'], ['own', 'Add my own']].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex-1 px-3 py-2 rounded-full ${tab === k ? 'bg-white shadow-sm' : 'text-stone-500'}`}>{label}</button>
          ))}
        </div>

        {tab === 'calendar' ? (
          <>
            <input className="field mb-4" type="search" placeholder="Search rallies, places or championships"
              value={search} onChange={e => setSearch(e.target.value)} />
            {loading ? (
              <div className="space-y-2">{[0, 1, 2, 3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-pulse" />)}</div>
            ) : list.length === 0 ? (
              <p className="text-center text-stone-500 text-sm py-6">
                No upcoming rallies match. <button className="font-bold text-carbon underline" onClick={() => setTab('own')}>Add your own</button>
              </p>
            ) : (
              <ul className="space-y-2">
                {list.map(ev => {
                  const have = already(ev)
                  return (
                    <li key={ev.id} className="bg-white border border-stone-200 rounded-xl p-3 flex items-center gap-3">
                      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${surfaceDot(ev.surface)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold leading-snug">{ev.name}</p>
                        <p className="text-sm text-stone-500">{formatRange(ev.date, ev.end_date)}{ev.location && ` · ${ev.location}`}</p>
                      </div>
                      {have
                        ? <span className="text-xs font-bold text-stone-400 flex-shrink-0 max-w-[4.5rem] text-right leading-tight">On your calendar</span>
                        : <button disabled={!!busy} onClick={() => pick(ev)}
                            className="pill-btn !py-2 !px-4 !text-sm bg-carbon text-orange flex-shrink-0 disabled:opacity-50">
                            {busy === ev.id ? '…' : 'Add'}
                          </button>}
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        ) : (
          <form onSubmit={saveOwn} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <div>
              <label className="label" htmlFor="name">Rally name</label>
              <input id="name" className="field" value={form.name} onChange={set('name')} placeholder="e.g. Club stages, test day" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="date">Start date</label>
                <input id="date" type="date" className="field" value={form.date} onChange={set('date')} />
              </div>
              <div>
                <label className="label" htmlFor="end">End date</label>
                <input id="end" type="date" className="field" value={form.end_date} min={form.date || undefined} onChange={set('end_date')} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="loc">Location</label>
              <input id="loc" className="field" value={form.location} onChange={set('location')} placeholder="Optional" />
            </div>
            <p className="text-xs text-stone-500">This also creates a Rally Logistics pack for it, so your crew info lives in one place.</p>
            <button type="submit" disabled={!!busy} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
              {busy === 'own' ? 'Adding…' : 'Add to my calendar'}
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
