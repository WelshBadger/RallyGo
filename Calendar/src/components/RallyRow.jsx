import { countdownLabel, formatRange } from '../lib/dates'
import { surfaceDot, surfaceLabel } from '../lib/surface'
import { ArrowUpRight } from './Icons'

export default function RallyRow({ rally, past = false, onEdit }) {
  const canEdit = onEdit && (!rally.shared || ['admin', 'editor'].includes(rally.role))
  const countdown = !past && rally.date ? countdownLabel(rally.date, rally.end_date) : null
  return (
    <div className={`bg-white rounded-2xl border border-stone-200 p-4 ${rally.cancelled ? 'opacity-50' : ''}`}>
      {/* The surface dot sits beside the name, not in its own column, so narrow phones keep the full card width */}
      <div>
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-bold text-[16px] leading-snug min-w-0 break-words ${rally.cancelled ? 'line-through' : ''}`}>
              <span className={`inline-block align-middle mr-2 -mt-0.5 w-2.5 h-2.5 rounded-full ${surfaceDot(rally.surface)}`} />
              {rally.name}
            </h3>
            {rally.cancelled
              ? <span className="text-[11px] font-bold text-red-600 bg-red-50 rounded-full px-2 py-0.5 flex-shrink-0">Cancelled</span>
              : countdown && <span className="text-[11px] font-bold text-orange-dark bg-orange/15 rounded-full px-2 py-0.5 flex-shrink-0">{countdown}</span>}
          </div>
          <p className="text-sm text-stone-500 mt-0.5">
            {formatRange(rally.date, rally.end_date)}
            {rally.location && <> · {rally.location}</>}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {rally.entryStatus === 'entered' && <Tag tone="green">Entered</Tag>}
            {rally.entryStatus === 'interested' && <Tag tone="amber">Interested</Tag>}
            {rally.surface && <Tag>{surfaceLabel(rally.surface)}</Tag>}
            {rally.driver && <Tag>Driver: {rally.driver}</Tag>}
            {rally.carNumber && <Tag>Car {rally.carNumber}</Tag>}
            {rally.club && <Tag tone="blue">From {rally.club}</Tag>}
            {rally.isCustom && !rally.clubEventId && <Tag>Added by you</Tag>}
            {rally.shared && <Tag>Shared with you{rally.role ? ` · ${rally.role}` : ''}</Tag>}
            {rally.championships.map(c => <Tag key={c}>{c}</Tag>)}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {rally.packUrl && <a href={rally.packUrl} className="pill-btn !py-2 !px-3.5 !text-sm bg-carbon text-orange">Pack <ArrowUpRight width="14" height="14" /></a>}
            {rally.infoUrl && <a href={rally.infoUrl} className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Rally info <ArrowUpRight width="14" height="14" /></a>}
            {past && rally.resultsUrl && <a href={rally.resultsUrl} className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Results <ArrowUpRight width="14" height="14" /></a>}
            {canEdit && <button type="button" onClick={() => onEdit(rally)} className="pill-btn !py-2 !px-3.5 !text-sm bg-stone-100 text-carbon">Edit</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

const TONES = {
  green: 'text-green-800 bg-green-100',
  amber: 'text-amber-800 bg-amber-100',
  blue: 'text-sky-800 bg-sky-100',
}
function Tag({ children, tone }) {
  return <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${TONES[tone] || 'text-stone-600 bg-stone-100'}`}>{children}</span>
}
