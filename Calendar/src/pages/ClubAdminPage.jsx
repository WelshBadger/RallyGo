import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { clubLinks, deleteClub, loadClub, orgLabel, removeMember, resetClubLink, setMemberRole, updateClub } from '../lib/clubs'
import { todayISO } from '../lib/dates'
import { copyText, shareUrl } from '../lib/native'
import ClubEventRow from '../components/ClubEventRow'
import ClubEventSheet from '../components/ClubEventSheet'
import { ArrowUpRight, Chevron, Plus } from '../components/Icons'

// A club or championship's dashboard for its admins: events, the link to
// send to members, who's joined, and the club's own details.
export default function ClubAdminPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true })
  const [editing, setEditing] = useState(null)
  const [tab, setTab] = useState('events')

  useEffect(() => {
    loadClub(id, user.id)
      .then(data => setState({ data }))
      .catch(() => setState({ error: true }))
  }, [id, user.id])

  const data = state.data
  const today = todayISO()
  const { upcoming, past } = useMemo(() => {
    const ev = data?.events || []
    return {
      upcoming: ev.filter(e => !e.date || (e.end_date || e.date) >= today),
      past: ev.filter(e => e.date && (e.end_date || e.date) < today).reverse(),
    }
  }, [data, today])

  if (state.loading) return <div className="min-h-dvh flex items-center justify-center text-carbon/50">Loading…</div>
  if (state.error || !data) {
    return (
      <div className="min-h-dvh pb-16">
        <header className="hero">
          <Link to="/club" className="inline-flex items-center gap-1 text-sm font-bold mb-4"><Chevron dir="left" /> Clubs</Link>
          <h1 className="display text-4xl">Club not found</h1>
        </header>
        <p className="max-w-xl mx-auto px-4 text-sm text-stone-500">{state.error ? 'Could not load this club. Check your signal and try again.' : "You're not a member of this club, or it has been deleted."}</p>
      </div>
    )
  }
  // Members see the club's calendar page, not the admin dashboard
  if (data.role !== 'admin') return <Navigate to={`/c/${data.club.token}`} replace />

  const { club } = data
  const noun = orgLabel(club)
  const update = (patch) => setState(s => ({ data: { ...s.data, ...patch } }))
  const onSaved = (ev, isNew) => update({
    events: (isNew ? [...data.events, ev] : data.events.map(e => (e.id === ev.id ? ev : e)))
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')),
  })
  const onDeleted = (evId) => update({ events: data.events.filter(e => e.id !== evId) })

  return (
    <div className="min-h-dvh pb-28">
      <header className="hero">
        <Link to="/club" className="inline-flex items-center gap-1 text-sm font-bold mb-4"><Chevron dir="left" /> Clubs</Link>
        <p className="text-xs font-bold uppercase tracking-wider opacity-70">{club.kind === 'championship' ? 'Championship' : 'Club'} · Admin</p>
        <h1 className="display text-[clamp(2.2rem,10vw,3.4rem)] break-words">{club.name}</h1>
        <p className="text-sm mt-2">{data.events.length} event{data.events.length === 1 ? '' : 's'} · {data.members.length} member{data.members.length === 1 ? '' : 's'}</p>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4 space-y-4">
        <ShareCard club={club} onReset={(token) => update({ club: { ...club, token } })} />

        <div className="flex bg-stone-200 rounded-full p-1 text-sm font-bold">
          {[['events', 'Events'], ['members', 'Members'], ['settings', 'Settings']].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex-1 px-2 py-2 rounded-full ${tab === k ? 'bg-white shadow-sm' : 'text-stone-500'}`}>{label}</button>
          ))}
        </div>

        {tab === 'events' && (
          <>
            {data.events.length === 0 && (
              <p className="text-sm text-stone-500 py-2">No events yet. Tap + to add your first one, then send the link above to your members.</p>
            )}
            <div className="space-y-3">
              {upcoming.map(e => <ClubEventRow key={e.id} event={e} action={<EditBtn onClick={() => setEditing(e)} />} />)}
            </div>
            {past.length > 0 && (
              <>
                <h3 className="label mt-6">Past</h3>
                <div className="space-y-3">{past.map(e => <ClubEventRow key={e.id} event={e} past action={<EditBtn onClick={() => setEditing(e)} />} />)}</div>
              </>
            )}
          </>
        )}

        {tab === 'members' && <Members data={data} userId={user.id} onChange={members => update({ members })} />}

        {tab === 'settings' && <Settings club={club} noun={noun} onSaved={c => update({ club: { ...club, ...c } })}
          onDeleted={() => navigate('/club', { replace: true })} />}
      </main>

      {tab === 'events' && (
        <button onClick={() => setEditing({})} aria-label="Add an event"
          className="fixed right-5 bottom-[calc(20px+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-carbon text-orange flex items-center justify-center shadow-lg active:scale-95 transition-transform">
          <Plus />
        </button>
      )}

      <ClubEventSheet clubId={club.id} event={editing} onClose={() => setEditing(null)} onSaved={onSaved} onDeleted={onDeleted} />
    </div>
  )
}

function EditBtn({ onClick }) {
  return <button type="button" onClick={onClick} className="pill-btn !py-2 !px-3.5 !text-sm bg-carbon text-orange">Edit</button>
}

function ShareCard({ club, onReset }) {
  const links = clubLinks(club.token)
  const noun = orgLabel(club)

  async function copy(text, msg) {
    try { await copyText(text); toast.success(msg) }
    catch { toast.error('Could not copy. Press and hold the link instead.') }
  }
  async function share() {
    if (await shareUrl(`${club.name} calendar`, links.page)) return
    copy(links.page, 'Link copied')
  }
  async function reset() {
    if (!window.confirm('Make a new link? The old link and any calendar subscriptions to it stop working. Members who already joined stay members.')) return
    try { onReset(await resetClubLink(club.id)); toast.success('New link made') }
    catch { toast.error('Could not reset. Check your signal.') }
  }

  return (
    <section className="bg-white rounded-2xl border border-stone-200 p-4">
      <h2 className="font-bold text-lg">Send your calendar to members</h2>
      <p className="text-sm text-stone-500 mt-1">
        Email, text or post this link. Members open it, join the {noun}, and add your events to their own rally calendar
        or subscribe in Apple or Google Calendar. Changes you make here reach them automatically.
      </p>
      <p className="mt-3 text-sm font-mono bg-stone-100 rounded-xl px-3 py-2 break-all select-all">{links.page}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button onClick={share} className="pill-btn !py-2 !px-4 !text-sm bg-carbon text-orange">Share</button>
        <button onClick={() => copy(links.page, 'Link copied')} className="pill-btn !py-2 !px-4 !text-sm bg-stone-100 text-carbon">Copy</button>
        <Link to={`/c/${club.token}`} className="pill-btn !py-2 !px-4 !text-sm bg-stone-100 text-carbon">See what members see <ArrowUpRight width="14" height="14" /></Link>
      </div>
      <button onClick={reset} className="text-xs font-bold text-stone-400 mt-3">Reset link</button>
    </section>
  )
}

function Members({ data, userId, onChange }) {
  const [busy, setBusy] = useState(null)
  const admins = data.members.filter(m => m.role === 'admin').length

  async function run(m, fn, msg) {
    setBusy(m.user_id)
    try { await fn(); toast.success(msg) }
    catch (err) { toast.error(err.message || 'Could not change that. Check your signal.') }
    finally { setBusy(null) }
  }
  const toggle = (m) => {
    const role = m.role === 'admin' ? 'member' : 'admin'
    if (role === 'member' && admins <= 1) { toast.error('A club needs at least one admin'); return }
    run(m, async () => {
      await setMemberRole(data.club.id, m.user_id, role)
      onChange(data.members.map(x => (x.user_id === m.user_id ? { ...x, role } : x)))
    }, role === 'admin' ? 'Made an admin' : 'Now a member')
  }
  const remove = (m) => {
    if (m.role === 'admin' && admins <= 1) { toast.error('A club needs at least one admin'); return }
    if (!window.confirm(`Remove ${m.name || m.email || 'this member'}? Events they already added stay on their calendar.`)) return
    run(m, async () => {
      await removeMember(data.club.id, m.user_id)
      onChange(data.members.filter(x => x.user_id !== m.user_id))
    }, 'Removed')
  }

  return (
    <section>
      <p className="text-sm text-stone-500 mb-3">People join by opening your link and adding an event, or tapping Join. Admins can add and edit events.</p>
      <ul className="space-y-2">
        {data.members.map(m => (
          <li key={m.user_id} className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold leading-snug break-words">{m.name || m.email || 'Member'}{m.user_id === userId && ' (you)'}</p>
                {m.name && m.email && <p className="text-sm text-stone-500 break-all">{m.email}</p>}
              </div>
              <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 flex-shrink-0 ${m.role === 'admin' ? 'bg-carbon text-orange' : 'bg-stone-100 text-stone-600'}`}>
                {m.role === 'admin' ? 'Admin' : 'Member'}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 mt-2 text-sm font-bold">
              <button disabled={busy === m.user_id} onClick={() => toggle(m)} className="text-carbon disabled:opacity-50">
                {m.role === 'admin' ? 'Make member' : 'Make admin'}
              </button>
              {m.user_id !== userId && (
                <button disabled={busy === m.user_id} onClick={() => remove(m)} className="text-red-600 disabled:opacity-50">Remove</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Settings({ club, noun, onSaved, onDeleted }) {
  const [form, setForm] = useState({ name: club.name, description: club.description || '', website: club.website || '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function save(e) {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Give it a name'); return }
    setBusy(true)
    try { await updateClub(club.id, form); onSaved({ ...form, name: form.name.trim() }); toast.success('Saved') }
    catch (err) { toast.error(err.message || "Couldn't save. Check your signal.") }
    finally { setBusy(false) }
  }
  async function remove() {
    if (!window.confirm(`Delete ${club.name}? Its events and link stop working for everyone. Events members already added stay on their calendars.`)) return
    setBusy(true)
    try { await deleteClub(club.id); toast.success('Deleted'); onDeleted() }
    catch (err) { toast.error(err.message || "Couldn't delete. Check your signal."); setBusy(false) }
  }

  return (
    <form onSubmit={save} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
      <div>
        <label className="label" htmlFor="cs-name">Name</label>
        <input id="cs-name" className="field" value={form.name} onChange={set('name')} />
      </div>
      <div>
        <label className="label" htmlFor="cs-desc">About</label>
        <textarea id="cs-desc" rows={3} className="field" value={form.description} onChange={set('description')} />
      </div>
      <div>
        <label className="label" htmlFor="cs-web">Website</label>
        <input id="cs-web" type="url" inputMode="url" className="field" value={form.website} onChange={set('website')} />
      </div>
      <button type="submit" disabled={busy} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">Save</button>
      <button type="button" onClick={remove} disabled={busy} className="text-sm font-bold text-red-600 disabled:opacity-50">Delete this {noun}</button>
    </form>
  )
}
