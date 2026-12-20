import { Link } from 'react-router-dom'
import { BackLink, Feature, SiteFooter, SiteNav, Step } from '../components/Site'

// Public website page for organisers: how a motor club or championship puts
// its calendar in front of its members and competitors. Club accounts
// themselves live at /club (behind sign-in).
export default function ClubsPage() {
  return (
    <div className="min-h-dvh">
      <header className="hero hero-wide">
        <SiteNav back={<BackLink to="/about">Home</BackLink>} />
        <div className="mt-8 md:mt-12 pb-4 max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-widest opacity-70">For clubs and championships</p>
          <h1 className="display text-[clamp(3rem,12vw,5.5rem)] mt-3">One link. Every member's calendar.</h1>
          <p className="font-semibold text-lg mt-4 max-w-[44ch]">
            Publish your club's events or your championship's rounds once. Members and competitors add them to their own rally calendar, or to Apple, Google or Outlook, in a tap.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-6">
            <Link to="/club" className="pill-btn bg-carbon text-orange">Sign in and set up</Link>
            <a href="#how" className="pill-btn bg-carbon/10 text-carbon">See how it works</a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5">
        <section className="mt-10 md:mt-14" aria-labelledby="how">
          <h2 id="how" className="display text-[clamp(2.4rem,8vw,3.6rem)] scroll-mt-6">How it works</h2>
          <ol className="grid md:grid-cols-2 gap-8 mt-8">
            <Step n="1" title="Sign in and create your club or championship">
              Use a free My Rally Calendar account. Whoever creates it becomes an admin and can add other committee members or organisers as admins.
            </Step>
            <Step n="2" title="Add your events">
              Rounds, rallies, autotests, nav events, socials and meetings, each with dates, venue, details and a link to regs or entries.
            </Step>
            <Step n="3" title="Send one link">
              Share your calendar link by email, WhatsApp, Facebook or your website. Anyone with the link can see the calendar, no account needed.
            </Step>
            <Step n="4" title="Members add it their way">
              They tap "Add to my rallies" for one event or all of them, or subscribe in Apple, Google or Outlook calendar.
            </Step>
          </ol>
        </section>

        <section className="mt-16" aria-labelledby="why">
          <h2 id="why" className="display text-[clamp(2.4rem,8vw,3.6rem)]">Why organisers use it</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            <Feature title="Dates stay in step">
              Move an event and the new date shows on every member's calendar that added it. No more out-of-date PDFs being passed round.
            </Feature>
            <Feature title="Championship rounds in one go">
              Competitors registering for your championship add every round to their season at once, with the championship already tagged.
            </Feature>
            <Feature title="Works with any calendar">
              Not everyone wants another app. The subscribe link puts your events straight into the calendar on their phone.
            </Feature>
            <Feature title="Linked to the rest of RallyGo">
              Competitors' rallies link through to Rally Logistics for travel, hotels and crew, and to RallyGo for rally info.
            </Feature>
            <Feature title="Several organisers">
              Give admin access to anyone on the committee so the calendar never relies on one person.
            </Feature>
            <Feature title="Free to start">
              Setting up a club or championship calendar costs nothing, and members don't need to pay either.
            </Feature>
          </div>
        </section>

        <section className="mt-16 bg-carbon text-white rounded-3xl p-6 md:p-10 text-center" aria-labelledby="start">
          <h2 id="start" className="display text-[clamp(2.4rem,8vw,3.6rem)] text-orange">Get your calendar out to members</h2>
          <p className="text-stone-300 mt-3">Sign in or create a free account, then create your club or championship.</p>
          <div className="flex flex-wrap justify-center gap-2.5 mt-6">
            <Link to="/club" className="pill-btn bg-orange text-carbon">Club or championship sign in</Link>
            <Link to="/about" className="pill-btn bg-white/10 text-white">I'm a competitor</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
