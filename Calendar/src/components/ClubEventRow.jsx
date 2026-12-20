import { countdownLabel, formatRange } from '../lib/dates'
import { surfaceDot } from '../lib/surface'
import { kindLabel } from '../lib/clubs'
import { ArrowUpRight } from './Icons'

// One club / championship event. `action` is the button on the right
// (Add / On your calendar / Edit), depending on who is looking.
export default function ClubEventRow({ event, past = false, action }) {
  const countdown = !past && !event.cancelled && event.date ? countdownLabel(event.date, event.end_date) : null
  return (
    <div className={`bg-white rounded-2xl border border-stone-200 p-4 ${event.cancelled ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className={`font-bold text-[16px] leading-snug min-w-0 break-words ${event.cancelled ? 'line-through' : ''}`}>
          <span className={`inline-block align-middle mr-2 -mt-0.5 w-2.5 h-2.5 rounded-full ${surfaceDot(event.surface)}`} />
          {event.name}
        </h3>
        {event.cancelled
          ? <span className="text-[11px] font-bold text-red-600 bg-red-50 rounded-full px-2 py-0.5 flex-shrink-0">Cancelled</span>
          : countdown && <span className="text-[11px] font-bold text-orange-dark bg-orange/15 rounded-full px-2 py-0.5 flex-shrink-0">{countdown}</span>}
      </div>
      <p className="text-sm text-stone-500 mt-0.5">
        {formatRange(event.date, event.end_date)}
        {event.location && <> · {event.location}</>}
      </p>
      <div className="flex flex-wrap gap-1.5 mt-2">
        <span className="text-[11px] font-semibold rounded-full px-2 py-0.5 text-stone-600 bg-stone-100">{kindLabel(event.kind)}</span>
      </div>
      {event.details && <p className="text-sm mt-2 whitespace-pre-line break-words">{event.details}</p>}
      {(event.link_url || action) && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {action}
          {event.link_url && (
            <a href={event.link_url} target="_blank" rel="noreferrer" className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">
              Event info <ArrowUpRight width="14" height="14" />
            </a>
          )}
        </div>
      )}
    </div>
  )
}
