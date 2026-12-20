import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

import PageHero from '../components/PageHero'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.returnTo || '/organiser'
  const [forgot, setForgot] = useState(location.state?.mode === 'forgot')
  const [resetSent, setResetSent] = useState(false)

  async function sendReset(e) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
    setLoading(false)
    if (error) { toast.error(error.message); return }
    setResetSent(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      await signIn(email, password)
      toast.success('Welcome back!')
      navigate(returnTo, { replace: true })
    } catch (err) {
      toast.error(err.message || 'Sign in failed. Check your email and password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <PageHero back={{ to: '/', label: 'Back' }} title="Organiser sign in" sub="Sign in to add and manage your rallies." />
    <main className="flex justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        {/* Sign in / Register */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-white/5 rounded-xl mb-6">
          <Link to="/login" state={location.state} className={`py-2 rounded-lg text-sm font-medium text-center no-underline transition-all ${true ? 'bg-rl-accent text-white' : 'text-white/50 hover:text-white'}`}>Sign in</Link>
          <Link to="/register" state={location.state} className={`py-2 rounded-lg text-sm font-medium text-center no-underline transition-all ${false ? 'bg-rl-accent text-white' : 'text-white/50 hover:text-white'}`}>Register</Link>
        </div>

        {forgot ? (
          <form onSubmit={sendReset} className="space-y-4">
            <p className="text-white/60 text-sm">Enter the email you sign in with and we'll send you a link to choose a new password.</p>
            <div>
              <label className="rl-label">Email</label>
              <input type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" className="rl-input" />
            </div>
            {resetSent && (
              <p role="status" className="text-sm font-semibold text-rl-accent bg-rl-accent/10 border border-rl-accent/25 rounded-xl px-3 py-2.5">If there's an account for {email.trim()}, a reset link is on its way. Check your inbox (and junk folder).</p>
            )}
            <button type="submit" disabled={loading} className="rl-btn-primary w-full justify-center flex items-center gap-2 mt-2">
              {loading ? '…' : resetSent ? 'Send again' : 'Send reset link'}
            </button>
            <p className="text-center text-white/40 text-sm">Remembered it? <button type="button" onClick={() => setForgot(false)} className="text-rl-accent">Back to sign in</button></p>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="rl-label">Email</label>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="rl-input"
            />
          </div>

          <div>
            <label className="rl-label">Password</label>
            <input
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="rl-input"
            />
            <button type="button" onClick={() => { setForgot(true); setResetSent(false) }} className="text-rl-accent text-sm mt-2">Forgotten password?</button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rl-btn-primary w-full justify-center flex items-center gap-2 mt-2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : 'Sign in'}
          </button>
        </form>
        )}
      </div>
    </main>
    </>
  )
}
