import { countdownLabel, formatRange } from '../lib/dates'
import { ArrowUpRight } from './Icons'

// Pinned at the top of the season: the next rally, always in view.
export default function NextRallyCard({ rally, onEdit }) {
  if (!rally) {
    return (
      <div>
        <p className="text-sm font-bold uppercase tracking-widest opacity-70">Next rally</p>
        <h2 className="display text-[2.6rem] mt-2 mb-2">Nothing booked yet</h2>
        <p className="font-semibold max-w-[30ch]">Add a rally from the calendar, or one of your own, to start your season.</p>
      </div>
    )
  }
  const countdown = countdownLabel(rally.date, rally.end_date)
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="text-sm font-bold uppercase tracking-widest opacity-70">Next rally</p>
        {countdown && (
          <span className="text-xs font-bold bg-carbon text-orange rounded-full px-2.5 py-1">{countdown}</span>
        )}
      </div>
      <h2 className="display text-[clamp(2.4rem,12vw,4rem)] mt-3 mb-2">{rally.name}</h2>
      <p className="font-semibold">
        {formatRange(rally.date, rally.end_date)}
        {rally.location && <span className="opacity-70"> · {rally.location}</span>}
      </p>
      {rally.carNumber && <p className="font-semibold mt-1">Car {rally.carNumber}</p>}
      <div className="flex flex-wrap gap-2 mt-4">
        {rally.packUrl && (
          <a href={rally.packUrl} className="pill-btn !px-3.5 bg-carbon text-orange">Open pack <ArrowUpRight /></a>
        )}
        {rally.infoUrl && (
          <a href={rally.infoUrl} className="pill-btn !px-3.5 bg-carbon/10 text-carbon">Rally info <ArrowUpRight /></a>
        )}
        {onEdit && (!rally.shared || ['admin', 'editor'].includes(rally.role)) && (
          <button type="button" onClick={() => onEdit(rally)} className="pill-btn !px-3.5 bg-carbon/10 text-carbon">Edit</button>
        )}
      </div>
    </div>
  )
}
