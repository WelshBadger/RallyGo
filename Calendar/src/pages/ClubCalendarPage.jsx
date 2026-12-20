import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { addClubEvents, addedClubEventIds, clubLinks, joinClub, loadClubCalendar, orgLabel, removeMember } from '../lib/clubs'
import { todayISO } from '../lib/dates'
import { copyText } from '../lib/native'
import ClubEventRow from '../components/ClubEventRow'
import { ArrowUpRight, Chevron } from '../components/Icons'

// The page a club or championship sends to its members. Anyone with the link
// can read it and subscribe in Apple / Google Calendar. Signed in, a member
// adds events to their own rally calendar (and joins the club as they do).
export default function ClubCalendarPage() {
  const { token } = useParams()
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true })
  const [added, setAdded] = useState(new Set())
  const [role, setRole] = useState(null)
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    loadClubCalendar(token)
      .then(data => setState({ data }))
      .catch(() => setState({ error: true }))
  }, [token])

  const clubId = state.data?.club?.id
  useEffect(() => {
    if (!user || !clubId) return
    addedClubEventIds(user.id).then(setAdded).catch(() => {})
    supabase.from('club_members').select('role').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
      .then(({ data }) => setRole(data?.role || null))
  }, [user, clubId])

  const today = todayISO()
  const { upcoming, past } = useMemo(() => {
    const ev = state.data?.events || []
    return {
      upcoming: ev.filter(e => !e.date || (e.end_date || e.date) >= today),
      past: ev.filter(e => e.date && (e.end_date || e.date) < today).reverse(),
    }
  }, [state.data, today])

  const club = state.data?.club
  const noun = orgLabel(club)
  const links = clubLinks(token)
  const toAdd = upcoming.filter(e => !e.cancelled && !added.has(e.id))

  function signIn() {
    navigate('/login', { state: { returnTo: `/c/${token}` } })
  }

  async function ensureMember() {
    if (role) return
    await joinClub(token)
    setRole('member')
  }

  async function add(events, key) {
    if (!user) { signIn(); return }
    setBusy(key)
    try {
      await ensureMember()
      await addClubEvents(user.id, club, events)
      setAdded(a => new Set([...a, ...events.map(e => e.id)]))
      toast.success(events.length === 1 ? `${events[0].name} added to your rallies` : `${events.length} events added to your rallies`)
    } catch (err) {
      toast.error(err.message || 'Could not add. Check your signal.')
    } finally {
      setBusy(null)
    }
  }

  async function join() {
    if (!user) { signIn(); return }
    setBusy('join')
    try { await ensureMember(); toast.success(`You've joined ${club.name}`) }
    catch (err) { toast.error(err.message || 'Could not join. Check your signal.') }
    finally { setBusy(null) }
  }

  async function leave() {
    if (!window.confirm(`Leave ${club.name}? Events you've added stay on your calendar but stop updating.`)) return
    setBusy('leave')
    try { await removeMember(club.id, user.id); setRole(null); toast.success('You left') }
    catch (err) { toast.error(err.message || 'Could not leave. Check your signal.') }
    finally { setBusy(null) }
  }

  const action = (e) => {
    if (e.cancelled) return null
    if (added.has(e.id)) return <span className="text-sm font-bold text-stone-400">On your calendar ✓</span>
    return (
      <button type="button" disabled={!!busy} onClick={() => add([e], e.id)}
        className="pill-btn !py-2 !px-3.5 !text-sm bg-carbon text-orange disabled:opacity-50">
        {busy === e.id ? 'Adding…' : 'Add to my rallies'}
      </button>
    )
  }

  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <Link to={user ? '/club' : '/'} className="inline-flex items-center gap-1 text-sm font-bold mb-4">
          <Chevron dir="left" /> {user ? 'Clubs' : 'Back'}
        </Link>
        {club && <p className="text-xs font-bold uppercase tracking-wider opacity-70">{club.kind === 'championship' ? 'Championship calendar' : 'Club calendar'}</p>}
        <h1 className="display text-[clamp(2.2rem,10vw,3.4rem)] break-words">{club ? club.name : 'Club calendar'}</h1>
        {club?.description && <p className="text-sm mt-2 max-w-md whitespace-pre-line">{club.description}</p>}
        {club?.website && (
          <a href={club.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold underline mt-2">
            Website <ArrowUpRight width="14" height="14" />
          </a>
        )}
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4 space-y-4">
        {state.loading && <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse" />)}</div>}
        {state.error && <p className="text-sm text-stone-500 py-4">Could not load this calendar. Check your signal and try again.</p>}
        {!state.loading && !state.error && !state.data && (
          <p className="text-sm text-stone-500 py-4">This link doesn't work any more. Ask the club for a new one.</p>
        )}

        {club && (
          <>
            {role === 'admin' && (
              <Link to={`/club/${club.id}`} className="flex items-center gap-3 bg-carbon text-white rounded-2xl p-4">
                <span className="flex-1 font-bold">You run this {noun}. Add or edit events</span>
                <Chevron />
              </Link>
            )}

            <section className="bg-white rounded-2xl border border-stone-200 p-4">
              <h2 className="font-bold text-lg">Put these on your calendar</h2>
              {!authLoading && !user ? (
                <>
                  <p className="text-sm text-stone-500 mt-1">Sign in to My Rally Calendar to add {noun} events to your own rally season. It's the same account as Rally Logistics.</p>
                  <button onClick={signIn} className="pill-btn w-full !py-2.5 !text-sm bg-carbon text-orange mt-3">Sign in or create an account</button>
                </>
              ) : (
                <>
                  <p className="text-sm text-stone-500 mt-1">Add events to your rally season. If the {noun} changes a date, your calendar changes too.</p>
                  {toAdd.length > 1 && (
                    <button disabled={!!busy} onClick={() => add(toAdd, 'all')} className="pill-btn w-full !py-2.5 !text-sm bg-carbon text-orange mt-3 disabled:opacity-50">
                      {busy === 'all' ? 'Adding…' : `Add all ${toAdd.length} upcoming events`}
                    </button>
                  )}
                  {!role && toAdd.length <= 1 && (
                    <button disabled={!!busy} onClick={join} className="pill-btn w-full !py-2.5 !text-sm bg-stone-100 text-carbon mt-3 disabled:opacity-50">
                      Join {club.name}
                    </button>
                  )}
                </>
              )}
              <div className="border-t border-stone-100 mt-4 pt-3">
                <p className="text-sm font-bold">Or subscribe in your phone's calendar</p>
                <p className="text-xs text-stone-500 mt-0.5">Shows every {noun} event and keeps itself up to date. No account needed.</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <a href={links.apple} className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Apple Calendar</a>
                  <a href={links.google} target="_blank" rel="noreferrer" className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Google Calendar</a>
                  <CopyFeed feed={links.feed} />
                </div>
              </div>
            </section>

            <h2 className="display text-3xl pt-2">Coming up</h2>
            {upcoming.length === 0 && <p className="text-sm text-stone-500">No upcoming events yet.</p>}
            <div className="space-y-3">{upcoming.map(e => <ClubEventRow key={e.id} event={e} action={user ? action(e) : null} />)}</div>

            {past.length > 0 && (
              <>
                <h2 className="display text-2xl pt-4">Earlier</h2>
                <div className="space-y-3">{past.map(e => <ClubEventRow key={e.id} event={e} past />)}</div>
              </>
            )}

            {role === 'member' && (
              <button onClick={leave} disabled={!!busy} className="text-sm font-bold text-stone-400 pt-4 disabled:opacity-50">Leave {club.name}</button>
            )}
          </>
        )}
      </main>
    </div>
  )
}

function CopyFeed({ feed }) {
  async function copy() {
    try { await copyText(feed); toast.success('Calendar link copied') }
    catch { toast.error('Could not copy') }
  }
  return <button type="button" onClick={copy} className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Outlook / other</button>
}
