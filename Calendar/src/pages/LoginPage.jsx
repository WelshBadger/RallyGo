import { BackLink } from '../components/Site'
import { isNative } from '../lib/native'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

// Same accounts as Rally Logistics. Sign-up mirrors Logistics so the
// profiles row (used for team member search) is filled in the same way.
export default function LoginPage() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState(location.state?.mode === 'signup' ? 'signup' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [marketing, setMarketing] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const returnTo = location.state?.returnTo || '/'

  if (!authLoading && user) return <Navigate to={returnTo} replace />

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() } } })
      if (error) { toast.error(error.message); setLoading(false); return }
      if (data.user?.id) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: name.trim() || null,
          email,
          marketing_consent: marketing,
          marketing_consent_at: marketing ? new Date().toISOString() : null,
        })
      }
      toast.success('Account created')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { toast.error(error.message); setLoading(false); return }
    }
    navigate(returnTo, { replace: true })
  }

  return (
    <div className="min-h-dvh">
      <header className="hero hero-narrow">
        {!isNative && <BackLink to="/">Back</BackLink>}
        <h1 className="display text-[clamp(2.8rem,15vw,5rem)] mt-6">My rallies</h1>
        <p className="font-semibold mt-2 max-w-[30ch]">Your whole season in one place. Sign in with your Rally Logistics account.</p>
      </header>
      <main className="max-w-sm mx-auto px-4 -mt-4">
        <form onSubmit={submit} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="field" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="field" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="pw">Password</label>
            <input id="pw" type="password" className="field" minLength={6} required value={password} onChange={e => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          </div>
          {mode === 'signup' && (
            <label className="flex items-start gap-2.5 text-xs text-stone-500">
              <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} className="mt-0.5 w-4 h-4 accent-orange" />
              I'm happy to be contacted with occasional updates, news and offers from Rally Logistics. You can opt out any time.
            </label>
          )}
          <button type="submit" disabled={loading} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
            {loading ? '…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="text-center text-sm text-stone-500 mt-5">
          {mode === 'signin'
            ? <>New here? <button className="font-bold text-carbon underline" onClick={() => setMode('signup')}>Create a free account</button></>
            : <>Already have an account? <button className="font-bold text-carbon underline" onClick={() => setMode('signin')}>Sign in</button></>}
        </p>
        <p className="text-center text-xs text-stone-400 mt-6 pb-8"><Link to="/privacy" className="underline">Privacy policy</Link></p>
      </main>
    </div>
  )
}
