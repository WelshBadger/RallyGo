import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { getOrCreateShare, resetShare, shareLinks } from '../lib/share'
import { ArrowUpRight, Chevron } from '../components/Icons'

// Share my season, and subscribe to it from Apple or Google Calendar.
export default function SharePage() {
  const { user } = useAuth()
  const [token, setToken] = useState(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getOrCreateShare(user.id).then(setToken).catch(() => setError(true))
  }, [user.id])

  const links = token ? shareLinks(token) : null

  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: 'My rally season', url: links.page }) } catch {}
      return
    }
    copy(links.page, 'Share link copied')
  }

  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast.success(msg) }
    catch { toast.error('Could not copy. Press and hold the link instead.') }
  }

  async function reset() {
    if (!window.confirm('Make a new link? Anyone using the old link or calendar subscription will lose access.')) return
    setBusy(true)
    try { setToken(await resetShare(user.id)); toast.success('New link made') }
    catch { toast.error('Could not reset. Check your signal.') }
    finally { setBusy(false) }
  }

  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold mb-4">
          <Chevron dir="left" /> My rallies
        </Link>
        <h1 className="display text-4xl">Share &amp; subscribe</h1>
        <p className="text-sm mt-2 max-w-sm">Send your season to your crew and family, or put it in your phone's calendar so it updates on its own.</p>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4 space-y-4">
        {error && <p className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2">Could not load your links. Check your signal and try again.</p>}
        {!links && !error && <div className="h-40 bg-white rounded-2xl animate-pulse" />}

        {links && (
          <>
            <section className="bg-white rounded-2xl border border-stone-200 p-4">
              <h2 className="font-bold text-lg">Share link</h2>
              <p className="text-sm text-stone-500 mt-1">Anyone with this link can see your rallies, dates and places. They can't change anything or see your packs.</p>
              <p className="mt-3 text-sm font-mono bg-stone-100 rounded-xl px-3 py-2 break-all select-all">{links.page}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={share} className="pill-btn !py-2 !px-4 !text-sm bg-carbon text-orange">Share</button>
                <button onClick={() => copy(links.page, 'Share link copied')} className="pill-btn !py-2 !px-4 !text-sm bg-stone-100 text-carbon">Copy</button>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-stone-200 p-4">
              <h2 className="font-bold text-lg">Add to your calendar</h2>
              <p className="text-sm text-stone-500 mt-1">Subscribes your phone's calendar to your season. New rallies and date changes show up automatically.</p>
              <div className="flex flex-col gap-2 mt-3">
                <a href={links.apple} className="pill-btn !py-2.5 !text-sm bg-carbon text-orange justify-center">Add to Apple Calendar <ArrowUpRight width="14" height="14" /></a>
                <a href={links.google} target="_blank" rel="noreferrer" className="pill-btn !py-2.5 !text-sm bg-stone-100 text-carbon justify-center">Add to Google Calendar <ArrowUpRight width="14" height="14" /></a>
                <button onClick={() => copy(links.feed, 'Calendar link copied')} className="text-sm font-bold text-stone-500 py-1">Copy calendar link (Outlook and others)</button>
              </div>
              <p className="text-xs text-stone-400 mt-2">Google can take a few hours to pick up changes. Apple usually updates within the hour.</p>
            </section>

            <button onClick={reset} disabled={busy} className="text-sm font-bold text-red-600 px-1 disabled:opacity-50">
              Reset links (stops the old ones working)
            </button>
          </>
        )}
      </main>
    </div>
  )
}
