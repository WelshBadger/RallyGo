import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { createClub, loadMyClubs } from '../lib/clubs'
import { Chevron } from '../components/Icons'

// Clubs and championships I run or belong to, and making a new one.
export default function MyClubsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [clubs, setClubs] = useState(null)
  const [error, setError] = useState(false)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ kind: 'club', name: '', description: '', website: '' })

  useEffect(() => {
    loadMyClubs(user.id)
      .then(list => { setClubs(list); if (!list.length) setCreating(true) })
      .catch(() => setError(true))
  }, [user.id])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const noun = form.kind === 'championship' ? 'championship' : 'club'

  async function create(e) {
    e.preventDefault()
    if (!form.name.trim()) { toast.error(`Give your ${noun} a name`); return }
    setBusy(true)
    try {
      const id = await createClub(form)
      toast.success(`${form.name.trim()} created`)
      navigate(`/club/${id}`)
    } catch (err) {
      toast.error(err.message || `Could not create the ${noun}`)
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold mb-4">
          <Chevron dir="left" /> My rallies
        </Link>
        <h1 className="display text-[clamp(2.4rem,11vw,3.6rem)]">Clubs &amp; championships</h1>
        <p className="text-sm mt-2 max-w-sm">Run a club or championship? Add your events, send one link to your members, and they put them on their own calendar.</p>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4 space-y-4">
        {error && <p className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2">Could not load your clubs. Check your signal and try again.</p>}
        {!clubs && !error && <div className="h-24 bg-white rounded-2xl animate-pulse" />}

        {clubs?.length > 0 && (
          <ul className="space-y-2">
            {clubs.map(c => (
              <li key={c.id}>
                <Link to={c.role === 'admin' ? `/club/${c.id}` : `/c/${c.token}`}
                  className="flex items-center gap-3 bg-white border border-stone-200 rounded-2xl p-4">
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold leading-snug break-words">{c.name}</span>
                    <span className="block text-sm text-stone-500">
                      {c.kind === 'championship' ? 'Championship' : 'Club'} · {c.role === 'admin' ? 'You run this' : 'Member'}
                    </span>
                  </span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {clubs && !creating && (
          <button onClick={() => setCreating(true)} className="pill-btn w-full bg-carbon text-orange">Create a club or championship</button>
        )}

        {creating && (
          <form onSubmit={create} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-lg">Create a {noun}</h2>
            <div className="flex bg-stone-200 rounded-full p-1 text-sm font-bold">
              {[['club', 'Club'], ['championship', 'Championship']].map(([k, label]) => (
                <button type="button" key={k} onClick={() => setForm(f => ({ ...f, kind: k }))}
                  className={`flex-1 px-3 py-2 rounded-full ${form.kind === k ? 'bg-white shadow-sm' : 'text-stone-500'}`}>{label}</button>
              ))}
            </div>
            <div>
              <label className="label" htmlFor="club-name">Name</label>
              <input id="club-name" className="field" value={form.name} onChange={set('name')}
                placeholder={form.kind === 'championship' ? 'e.g. Welsh Forest Rally Championship' : 'e.g. Bristol Motor Club'} />
            </div>
            <div>
              <label className="label" htmlFor="club-desc">About</label>
              <textarea id="club-desc" rows={2} className="field" value={form.description} onChange={set('description')} placeholder="Optional. Shown at the top of your calendar." />
            </div>
            <div>
              <label className="label" htmlFor="club-web">Website</label>
              <input id="club-web" type="url" inputMode="url" className="field" value={form.website} onChange={set('website')} placeholder="Optional" />
            </div>
            <p className="text-xs text-stone-500">You'll be its admin. You can make other members admins later.</p>
            <button type="submit" disabled={busy} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
              {busy ? 'Creating…' : `Create ${noun}`}
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
