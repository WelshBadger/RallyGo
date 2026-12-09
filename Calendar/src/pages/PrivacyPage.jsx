import { Link } from 'react-router-dom'
import { Chevron } from '../components/Icons'
import { CONTACT_EMAIL } from '../lib/config'

// Privacy policy for the website and the App Store / Google Play app.
// Public page (no sign-in) so the stores can link to it:
// https://calendar.rallygo.co.uk/privacy
const UPDATED = '9 December 2026'

export default function PrivacyPage() {
  const contact = CONTACT_EMAIL
    ? <a className="underline font-semibold" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    : 'us through the RallyGo website'
  return (
    <div className="min-h-dvh pb-16">
      <header className="hero">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold mb-4">
          <Chevron dir="left" /> My rallies
        </Link>
        <h1 className="display text-4xl">Privacy policy</h1>
        <p className="text-sm mt-2">Last updated {UPDATED}</p>
      </header>
      <main className="max-w-xl mx-auto px-4 -mt-4">
        <article className="bg-white rounded-2xl border border-stone-200 p-5 text-sm leading-relaxed space-y-4 [&_h2]:font-bold [&_h2]:text-base [&_h2]:text-carbon [&_ul]:list-disc [&_ul]:pl-5 text-stone-700">
          <p>My Rallies (the RallyGo rally calendar) is run by RallyGo / Rally Logistics. It uses the same account as Rally Logistics. This policy explains what we keep about you and why.</p>

          <h2>What we keep</h2>
          <ul>
            <li><b>Your account:</b> name, email address, a securely hashed password, and whether you agreed to hear from us.</li>
            <li><b>Your season:</b> the rallies you add, with dates, places, championship, surface, driver, entry status and notes, plus your Rally Logistics packs.</li>
            <li><b>Share links:</b> a secret token if you create a share link or calendar subscription.</li>
            <li><b>Imported calendars:</b> if you import a championship calendar, the PDF or photo is sent to our AI provider to read the dates and is not stored afterwards.</li>
          </ul>

          <h2>How we use it</h2>
          <p>Only to run the calendar and Rally Logistics for you: showing your season, sharing it with the people you choose, and linking to rally information. We only send you news and offers if you ticked the box to agree. We don't sell your data or use it for advertising, and the app contains no ads or third-party tracking.</p>

          <h2>Who handles it for us</h2>
          <ul>
            <li>Supabase: database and sign-in.</li>
            <li>Vercel: hosts the website and counts anonymous page visits.</li>
            <li>Anthropic: reads imported championship calendars.</li>
          </ul>

          <h2>Who can see your season</h2>
          <p>Only you, team members you add to a pack, and anyone you give your share link to. Share links show rally names, dates and places only. You can reset a share link at any time to stop it working.</p>

          <h2>Keeping and deleting your data</h2>
          <p>We keep your data while you have an account. You can delete your account and all its data at any time from Account → Delete account in the app, or at <a className="underline font-semibold" href="/delete-account">calendar.rallygo.co.uk/delete-account</a>. Deletion is immediate and permanent.</p>

          <h2>Your rights</h2>
          <p>Under UK GDPR you can ask for a copy of your data, ask us to correct or delete it, or object to how we use it. Contact {contact}. You can also complain to the Information Commissioner's Office (ico.org.uk).</p>

          <h2>Children</h2>
          <p>The app is for rally competitors and isn't aimed at children under 13.</p>
        </article>
      </main>
    </div>
  )
}
