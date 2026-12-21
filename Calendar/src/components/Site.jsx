import { Link } from 'react-router-dom'
import { Chevron } from './Icons'
import { useAuth } from '../context/AuthContext'
import { LOGISTICS_URL, RALLYGO_URL } from '../lib/config'

// Shared bits of the public website (home page and clubs page): the bar at the
// top with a back button and the sign-in links, and the footer.
export function SiteNav({ back }) {
  const { user } = useAuth()
  return (
    <nav className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      {back}
      <div className="flex gap-2 ml-auto">
        <Link to="/clubs" className="text-sm font-bold bg-carbon/10 rounded-full px-3 py-1.5">Clubs & championships</Link>
        {!user && <Link to="/login" className="text-sm font-bold bg-carbon text-orange rounded-full px-3 py-1.5">Sign in</Link>}
      </div>
    </nav>
  )
}

export function BackLink({ to, href, children }) {
  const cls = 'inline-flex items-center gap-1 text-sm font-bold'
  const body = <><Chevron dir="left" /> {children}</>
  return href ? <a href={href} className={cls}>{body}</a> : <Link to={to} className={cls}>{body}</Link>
}

export function SiteFooter() {
  return (
    <footer className="bg-carbon text-stone-300 mt-20">
      <div className="max-w-5xl mx-auto px-5 py-10 flex flex-col sm:flex-row gap-6 sm:items-end justify-between">
        <div>
          <p className="display text-3xl text-orange">My Rally Calendar</p>
          <p className="text-sm mt-2 max-w-[40ch]">Part of the RallyGo family, alongside RallyGo for organisers and Rally Logistics for crews.</p>
        </div>
        <ul className="text-sm font-semibold flex flex-wrap gap-x-5 gap-y-2">
          <li><a className="hover:text-white" href={RALLYGO_URL}>RallyGo</a></li>
          <li><a className="hover:text-white" href={LOGISTICS_URL}>Rally Logistics</a></li>
          <li><Link className="hover:text-white" to="/clubs">Clubs & championships</Link></li>
          <li><Link className="hover:text-white" to="/privacy">Privacy</Link></li>
        </ul>
      </div>
    </footer>
  )
}

// A numbered step in a "how it works" list.
export function Step({ n, title, children }) {
  return (
    <li className="flex gap-4">
      <span className="display text-orange-dark text-5xl w-10 shrink-0 text-right">{n}</span>
      <div className="pt-1">
        <h3 className="font-bold text-lg">{title}</h3>
        <p className="text-stone-600 mt-1 leading-relaxed">{children}</p>
      </div>
    </li>
  )
}

export function Feature({ title, children }) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-5">
      <h3 className="font-bold text-lg">{title}</h3>
      <p className="text-stone-600 mt-1.5 leading-relaxed text-[15px]">{children}</p>
    </div>
  )
}
