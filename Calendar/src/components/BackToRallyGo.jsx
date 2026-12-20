import { Chevron } from './Icons'
import { RALLYGO_URL } from '../lib/config'
import { isNative } from '../lib/native'

// The calendar's home screen is opened from RallyGo's Competitor choices, which live on
// another site, so a router Link can't get back there. The phone app has no choices
// screen above it, so there is nothing to go back to and the link is hidden.
export default function BackToRallyGo({ className = '' }) {
  if (isNative) return null
  return (
    <a href={`${RALLYGO_URL}/competitor`} className={`inline-flex items-center gap-1 text-sm font-bold ${className}`}>
      <Chevron dir="left" /> Back
    </a>
  )
}
