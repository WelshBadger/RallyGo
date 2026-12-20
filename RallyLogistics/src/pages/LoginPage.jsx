import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import PageHero from '../components/PageHero'

export default function LoginPage() {
  const location = useLocation()
  const [mode, setMode] = useState(location.state?.mode === 'forgot' ? 'forgot' : 'signin')
  const [resetSent, setResetSent] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [marketing, setMarketing] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const returnTo = location.state?.returnTo || '/'

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
      setLoading(false)
      if (error) { toast.error(error.message); return }
      setResetSent(true)
      return
    }
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: name.trim() } },
      })
      if (error) { toast.error(error.message); setLoading(false); return }
      const uid = data.user?.id
      if (uid) {
        await supabase.from('profiles').upsert({
          id: uid,
          full_name: name.trim() || null,
          email,
          marketing_consent: marketing,
          marketing_consent_at: marketing ? new Date().toISOString() : null,
        })
      }
      toast.success('Account created — welcome!')
      navigate('/subscription', { state: { returnTo } })
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { toast.error(error.message); setLoading(false); return }
      navigate(returnTo)
    }
  }

  return (
    <>
    <PageHero back={{ to: '/', label: 'All events' }} title={mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Reset password' : 'Sign in'} sub="Rally Logistics, by RallyHQ" />
    <main className="flex justify-center px-4 py-6">
      <div className="w-full max-w-sm">

        {mode === 'signup' && (
          <div className="bg-rl-accent/10 border border-rl-accent/25 rounded-xl px-4 py-3 mb-5 text-center">
            <p className="text-rl-accent text-sm font-semibold">Free access until 31 December 2026</p>
            <p className="text-white/40 text-xs mt-0.5">After that, just £4.99 / year</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 bg-rl-card border border-white/10 rounded-2xl p-6">
          {mode === 'signup' && (
            <div>
              <label className="text-white/50 text-xs uppercase tracking-wide mb-1.5 block">Full name</label>
              <input type="text" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)}
                className="rl-input" placeholder="Your name" required />
              <p className="text-white/30 text-[11px] mt-1">So teammates can find and invite you.</p>
            </div>
          )}
          {mode === 'forgot' && (
            <p className="text-white/60 text-sm">Enter the email you sign in with and we'll send you a link to choose a new password.</p>
          )}
          <div>
            <label className="text-white/50 text-xs uppercase tracking-wide mb-1.5 block">Email</label>
            <input type="email" name="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
              className="rl-input" placeholder="you@example.com" required />
          </div>
          {mode === 'forgot' && resetSent && (
            <p role="status" className="text-sm font-semibold text-rl-accent bg-rl-accent/10 border border-rl-accent/25 rounded-xl px-3 py-2.5">If there's an account for {email.trim()}, a reset link is on its way. Check your inbox (and junk folder).</p>
          )}
          {mode !== 'forgot' && <div>
            <label className="text-white/50 text-xs uppercase tracking-wide mb-1.5 block">Password</label>
            <input type="password" name="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)}
              className="rl-input" placeholder="••••••••" required minLength={6} />
            {mode === 'signin' && (
              <button type="button" onClick={() => { setMode('forgot'); setResetSent(false) }} className="text-rl-accent text-sm mt-2">Forgotten password?</button>
            )}
          </div>}
          {mode === 'signup' && (
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-white/20 accent-rl-accent flex-shrink-0" />
              <span className="text-white/50 text-xs leading-snug">
                I'm happy to be contacted with occasional updates, news and offers from Rally Logistics. You can opt out any time.
              </span>
            </label>
          )}
          <button type="submit" disabled={loading} className="rl-btn-primary w-full justify-center disabled:opacity-50">
            {loading ? '…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? (resetSent ? 'Send again' : 'Send reset link') : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-white/30 text-sm mt-5">
          {mode === 'forgot' ? (
            <>Remembered it?{' '}
              <button onClick={() => setMode('signin')} className="text-rl-accent">Back to sign in</button>
            </>
          ) : mode === 'signin' ? (
            <>New to Rally Logistics?{' '}
              <button onClick={() => setMode('signup')} className="text-rl-accent">Create a free account</button>
            </>
          ) : (
            <>Already have an account?{' '}
              <button onClick={() => setMode('signin')} className="text-rl-accent">Sign in</button>
            </>
          )}
        </p>
      </div>
    </main>
    </>
  )
}
