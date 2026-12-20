import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BackLink } from '../components/Site'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

// Where the "reset your password" email link lands. Supabase signs the person
// in from the link, then they choose a new password here.
const linkError = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
  return params.get('error_description') || params.get('error')
})()

export default function ResetPasswordPage() {
  const { user, loading: authLoading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  async function submit(e) {
    e.preventDefault()
    if (password !== confirm) { toast.error("The two passwords don't match"); return }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (error) { toast.error(error.message); return }
    toast.success('Password changed')
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-dvh">
      <header className="hero hero-narrow">
        <BackLink to="/login">Back to sign in</BackLink>
        <h1 className="display text-[clamp(2.4rem,12vw,4.2rem)] mt-6">New password</h1>
        <p className="font-semibold mt-2 max-w-[30ch]">Choose a new password for your account.</p>
      </header>
      <main className="max-w-sm mx-auto px-4 -mt-4 pb-10">
        {authLoading ? (
          <p className="text-center text-carbon/50 py-10">Loading…</p>
        ) : !user ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <p className="font-semibold">This reset link has expired or has already been used.</p>
            {linkError && <p className="text-sm text-stone-500">{linkError}</p>}
            <Link to="/login" state={{ mode: 'forgot' }} className="pill-btn w-full bg-carbon text-orange text-center block">Send a new link</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <p className="text-sm text-stone-600">Signed in as <strong>{user.email}</strong></p>
            <div>
              <label className="label" htmlFor="pw">New password</label>
              <input id="pw" type="password" className="field" minLength={6} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pw2">Type it again</label>
              <input id="pw2" type="password" className="field" minLength={6} required autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} />
            </div>
            <button type="submit" disabled={saving} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
              {saving ? '…' : 'Save new password'}
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
