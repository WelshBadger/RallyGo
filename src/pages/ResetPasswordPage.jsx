import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import PageHero from '../components/PageHero'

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
    navigate('/organiser', { replace: true })
  }

  return (
    <>
    <PageHero back={{ to: '/login', label: 'Back to sign in' }} title="New password" sub="Choose a new password for your account." />
    <main className="flex justify-center px-4 py-6">
      <div className="w-full max-w-sm">
        {authLoading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-white/10 border-t-rl-accent rounded-full animate-spin" /></div>
        ) : !user ? (
          <div className="bg-rl-card border border-white/10 rounded-2xl p-6 space-y-3">
            <p className="font-semibold">This reset link has expired or has already been used.</p>
            {linkError && <p className="text-white/40 text-sm">{linkError}</p>}
            <Link to="/login" state={{ mode: 'forgot' }} className="rl-btn-primary w-full justify-center">Send a new link</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 bg-rl-card border border-white/10 rounded-2xl p-6">
            <p className="text-white/50 text-sm">Signed in as <strong className="text-white">{user.email}</strong></p>
            <div>
              <label className="text-white/50 text-xs uppercase tracking-wide mb-1.5 block">New password</label>
              <input type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}
                className="rl-input" placeholder="••••••••" required minLength={6} />
            </div>
            <div>
              <label className="text-white/50 text-xs uppercase tracking-wide mb-1.5 block">Type it again</label>
              <input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}
                className="rl-input" placeholder="••••••••" required minLength={6} />
            </div>
            <button type="submit" disabled={saving} className="rl-btn-primary w-full justify-center disabled:opacity-50">
              {saving ? '…' : 'Save new password'}
            </button>
          </form>
        )}
      </div>
    </main>
    </>
  )
}
