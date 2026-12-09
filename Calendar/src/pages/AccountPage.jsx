import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { supabase, SUPABASE_URL, SUPABASE_KEY } from '../lib/supabase'
import { Chevron } from '../components/Icons'

// Account: sign out, privacy policy and account deletion. Apple and Google
// both require apps that let people sign up to let them delete the account
// from inside the app. Also reachable on the web at /delete-account, which is
// the link given to Google Play for its account deletion form.
export default function AccountPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)

  async function deleteAccount() {
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch(`${SUPABASE_URL}/functions/v1/delete-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Could not delete your account')
      await supabase.auth.signOut().catch(() => {})
      localStorage.clear()
      toast.success('Your account has been deleted')
      navigate('/login', { replace: true })
    } catch (e) {
      toast.error(e.message || 'Could not delete your account. Check your signal.')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold mb-4">
          <Chevron dir="left" /> My rallies
        </Link>
        <h1 className="display text-4xl">Account</h1>
        <p className="text-sm mt-2 break-all">Signed in as <b>{user.email}</b></p>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4 space-y-4">
        <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
          <p className="text-sm text-stone-500">This is the same account you use for Rally Logistics.</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={signOut} className="pill-btn !py-2 !px-4 !text-sm bg-carbon text-orange">Sign out</button>
            <Link to="/privacy" className="pill-btn !py-2 !px-4 !text-sm bg-stone-100 text-carbon">Privacy policy</Link>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-red-200 p-4">
          <h2 className="font-bold text-lg">Delete account</h2>
          <p className="text-sm text-stone-500 mt-1">
            Permanently deletes your account and everything in it: your rallies, packs, team chat messages and share links,
            in this app and in Rally Logistics. Packs you've shared with your team are deleted for them too. This can't be undone.
          </p>
          {!confirming ? (
            <button onClick={() => setConfirming(true)} className="pill-btn !py-2 !px-4 !text-sm bg-red-600 text-white mt-3">Delete my account</button>
          ) : (
            <div className="mt-3 space-y-2">
              <label className="label" htmlFor="confirm">Type DELETE to confirm</label>
              <input id="confirm" className="field" autoCapitalize="characters" autoComplete="off" value={typed} onChange={e => setTyped(e.target.value)} />
              <div className="flex gap-2">
                <button onClick={deleteAccount} disabled={busy || typed.trim().toUpperCase() !== 'DELETE'}
                  className="pill-btn !py-2 !px-4 !text-sm bg-red-600 text-white disabled:opacity-40">
                  {busy ? 'Deleting…' : 'Delete permanently'}
                </button>
                <button onClick={() => { setConfirming(false); setTyped('') }} className="pill-btn !py-2 !px-4 !text-sm bg-stone-100 text-carbon">Cancel</button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
