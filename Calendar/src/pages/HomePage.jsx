import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Chevron } from '../components/Icons'
import { BackLink, Feature, SiteFooter, SiteNav, Step } from '../components/Site'
import { useAuth } from '../context/AuthContext'
import { RALLYGO_CHOICES, cameFromRallyGo } from '../lib/cameFrom'
import { isNative } from '../lib/native'

// Public website: what My Rally Calendar is and how it works. Shown at "/" to
// visitors who aren't signed in on the web (signed-in people go straight to
// their season), and always at /about.
export default function HomePage() {
  return (
    <div className="min-h-dvh">
      <header className="hero hero-wide">
        <SiteNav back={<HomeBack />} />
        <div className="grid md:grid-cols-[1.15fr_1fr] gap-8 md:gap-12 items-center mt-8 md:mt-12 pb-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest opacity-70">My Rally Calendar</p>
            <h1 className="display text-[clamp(3rem,13vw,6rem)] mt-3">Your rally season, always in view.</h1>
            <p className="font-semibold text-lg mt-4 max-w-[36ch]">
              Every rally you're doing this year in one calendar, with your next one pinned at the top. Free for competitors, co-drivers and crews.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-6">
              <Link to="/login" state={{ mode: 'signup' }} className="pill-btn bg-carbon text-orange">Start my calendar, it's free</Link>
              <Link to="/clubs" className="pill-btn bg-carbon/10 text-carbon">I run a club or championship</Link>
            </div>
          </div>
          <PreviewCard />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5">
        <section className="mt-10 md:mt-14" aria-labelledby="how">
          <h2 id="how" className="display text-[clamp(2.4rem,8vw,3.6rem)]">How it works</h2>
          <ol className="grid md:grid-cols-3 gap-8 mt-8">
            <Step n="1" title="Sign in">
              Create a free account, or use the one you already have for Rally Logistics. It's the same login.
            </Step>
            <Step n="2" title="Add your rallies">
              Pick events from the RallyGo calendar, find a whole championship by name, import the championship PDF, or add any rally of your own.
            </Step>
            <Step n="3" title="Open it before every event">
              Your next rally sits at the top with a countdown. One tap opens its Rally Logistics pack or the rally info.
            </Step>
          </ol>
        </section>

        <section className="mt-16" aria-labelledby="features">
          <h2 id="features" className="display text-[clamp(2.4rem,8vw,3.6rem)]">Everything for your season</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            <Feature title="Find a championship in seconds">
              Type a championship or rally and the year, and the calendar searches the web for the dates. Check them, then add every round in one go.
            </Feature>
            <Feature title="Import the championship PDF">
              Got the calendar as a PDF, a screenshot or a photo of the noticeboard? Upload it and the rounds are read for you.
            </Feature>
            <Feature title="Linked to Rally Logistics">
              Each rally links to its Rally Logistics pack, so travel, hotel, service and your crew are one tap away.
            </Feature>
            <Feature title="Share with your driver and family">
              Send a read-only link so your driver, co-driver or family can see your season. Reset it any time to stop it working.
            </Feature>
            <Feature title="In your phone's calendar">
              Subscribe in Apple, Google or Outlook calendar and your rallies appear alongside everything else, kept up to date.
            </Feature>
            <Feature title="Filter your year">
              Filter by surface, championship, driver or entry status, and switch between upcoming, past and any year.
            </Feature>
          </div>
        </section>

        <section className="mt-16 bg-carbon text-white rounded-3xl p-6 md:p-10 grid md:grid-cols-[1.3fr_1fr] gap-6 items-center" aria-labelledby="clubs">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-orange">For clubs and championships</p>
            <h2 id="clubs" className="display text-[clamp(2.4rem,8vw,3.6rem)] mt-3">Send your calendar to every member and competitor.</h2>
            <p className="text-stone-300 mt-4 max-w-[48ch] leading-relaxed">
              Clubs and championships sign in and publish their calendar: rounds, rallies, autotests, nav events, socials and meetings. Send one link. Members and competitors add the events to their own rally calendar in a tap, or subscribe in Apple, Google or Outlook. Change a date and it changes for everyone.
            </p>
          </div>
          <div className="flex flex-wrap md:flex-col gap-2.5 md:items-stretch">
            <Link to="/clubs" className="pill-btn bg-orange text-carbon">How it works for organisers</Link>
            <Link to="/club" className="pill-btn bg-white/10 text-white">Club or championship sign in</Link>
          </div>
        </section>

        <section className="mt-16 text-center" aria-labelledby="start">
          <h2 id="start" className="display text-[clamp(2.4rem,8vw,3.6rem)]">Ready for the new season?</h2>
          <p className="text-stone-600 mt-3">Free to use. Works on any phone, tablet or computer.</p>
          <div className="flex flex-wrap justify-center gap-2.5 mt-6">
            <Link to="/login" state={{ mode: 'signup' }} className="pill-btn bg-carbon text-orange">Create my free calendar</Link>
            <Link to="/login" className="pill-btn bg-carbon/10 text-carbon">I already have an account</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

// Signed in, back is the season. Signed out, this is the front page, so back is
// whatever page they were on before; opened fresh, there is nothing to go back to.
function HomeBack() {
  const { user } = useAuth()
  const navigate = useNavigate()
  if (user || isNative) return <BackLink to="/">My rallies</BackLink>
  if (cameFromRallyGo) return <BackLink href={RALLYGO_CHOICES}>RallyGo</BackLink>
  // React Router numbers its history entries; 0 is the page the visit started on
  if (!(window.history.state?.idx > 0) && !document.referrer) return null
  return (
    <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-bold">
      <Chevron dir="left" /> Back
    </button>
  )
}

// A static picture of the "next rally" card from the real calendar, so a
// visitor can see what they'll get before signing up.
function PreviewCard() {
  return (
    <div aria-hidden="true" className="bg-carbon text-white rounded-3xl p-5 shadow-2xl shadow-carbon/30 md:rotate-[-2deg] max-w-md w-full md:justify-self-end">
      <div className="flex items-center gap-2">
        <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Next rally</p>
        <span className="text-xs font-bold bg-orange text-carbon rounded-full px-2.5 py-1">in 12 days</span>
      </div>
      <p className="display text-orange text-[clamp(2.2rem,9vw,3rem)] mt-3">Cambrian Rally</p>
      <p className="font-semibold text-stone-300 mt-1">Sat 24 Oct · Llandudno</p>
      <div className="flex flex-wrap gap-2 mt-4">
        <span className="pill-btn !px-3.5 !py-2 !text-sm bg-orange text-carbon">Open pack <ArrowUpRight /></span>
        <span className="pill-btn !px-3.5 !py-2 !text-sm bg-white/10">Rally info <ArrowUpRight /></span>
      </div>
      <ul className="mt-5 divide-y divide-white/10 text-sm">
        {[['7 Nov', 'Rallye Sunseeker', 'Gravel'], ['21 Nov', 'Tour of Epynt', 'Gravel'], ['5 Dec', 'Clubmans Stages', 'Tarmac']].map(([d, n, s]) => (
          <li key={n} className="flex items-center gap-3 py-2.5">
            <span className="w-14 font-bold text-stone-400">{d}</span>
            <span className="font-semibold flex-1">{n}</span>
            <span className="text-xs font-bold bg-white/10 rounded-full px-2 py-0.5">{s}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
