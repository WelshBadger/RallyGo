import { useState } from 'react'
import Sheet, { Chip } from './Sheet'
import { SURFACE, SURFACE_OPTIONS, surfaceDot } from '../lib/surface'
import { EMPTY_FILTERS, STATUS, activeCount, filterOptions } from '../lib/filters'

const SECTIONS = [
  { key: 'year', title: 'Year', none: 'Date to be confirmed' },
  { key: 'surface', title: 'Surface', none: 'Surface not set' },
  { key: 'championship', title: 'Championship', none: 'No championship' },
  { key: 'driver', title: 'Driver', none: 'No driver set' },
  { key: 'status', title: 'Entry', none: 'Not marked' },
]

function optionLabel(key, o, none) {
  if (o.value === 'none') return none
  if (key === 'surface') return SURFACE[o.value]?.label || o.value
  if (key === 'status') return STATUS[o.value] || o.value
  return o.label || o.value
}

// A row of filter pills under the Season heading. Tapping one opens a sheet
// with every filter; anything picked shows as a removable chip.
export default function FilterBar({ rallies, filters, onChange, shown, total }) {
  const [open, setOpen] = useState(false)
  const options = filterOptions(rallies)
  options.year.sort((a, b) => (a.value === 'none') - (b.value === 'none') || a.value.localeCompare(b.value))
  // Surfaces: always offer the main ones, even before any rally uses them
  const surfaceOpts = [
    ...SURFACE_OPTIONS.map(v => options.surface.find(o => o.value === v) || { value: v, count: 0 }),
    ...options.surface.filter(o => !SURFACE_OPTIONS.includes(o.value)),
  ].filter(o => o.count > 0 || ['gravel', 'tarmac'].includes(o.value))

  const toggle = (key, value) => {
    const cur = filters[key] || []
    onChange({ ...filters, [key]: cur.includes(value) ? cur.filter(v => v !== value) : [...cur, value] })
  }
  const n = activeCount(filters)

  const picked = SECTIONS.flatMap(s => (filters[s.key] || []).map(v => {
    const o = (s.key === 'surface' ? surfaceOpts : options[s.key]).find(x => x.value === v) || { value: v }
    return { key: s.key, value: v, label: optionLabel(s.key, o, s.none) }
  }))

  return (
    <div className="mb-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
        <button type="button" onClick={() => setOpen(true)}
          className={`flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${n ? 'bg-carbon text-orange' : 'bg-white border border-stone-300'}`}>
          <FilterIcon /> Filter{n ? ` · ${n}` : ''}
        </button>
        {picked.map(p => (
          <button key={p.key + p.value} type="button" onClick={() => toggle(p.key, p.value)}
            aria-label={`Remove filter ${p.label}`}
            className="flex-shrink-0 inline-flex items-center gap-1.5 rounded-full pl-3.5 pr-2.5 py-2 text-sm font-bold bg-orange/25 text-carbon">
            {p.key === 'surface' && p.value !== 'none' && <span className={`w-2 h-2 rounded-full ${surfaceDot(p.value)}`} />}
            {p.label} <span aria-hidden="true" className="text-base leading-none">×</span>
          </button>
        ))}
        {!n && SECTIONS.filter(s => s.key !== 'year').map(s => (
          <button key={s.key} type="button" onClick={() => setOpen(true)}
            className="flex-shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold bg-white border border-stone-200 text-stone-500">
            {s.title}
          </button>
        ))}
      </div>
      {n > 0 && (
        <p className="text-xs text-stone-500 mt-2">
          Showing {shown} of {total} {total === 1 ? 'rally' : 'rallies'}.{' '}
          <button type="button" className="font-bold underline" onClick={() => onChange(EMPTY_FILTERS)}>Clear filters</button>
        </p>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Filter your season"
        footer={
          <div className="flex gap-2">
            <button type="button" disabled={!n} onClick={() => onChange(EMPTY_FILTERS)}
              className="pill-btn bg-stone-100 text-carbon disabled:opacity-40">Clear</button>
            <button type="button" onClick={() => setOpen(false)} className="pill-btn flex-1 bg-carbon text-orange">
              Show {shown} {shown === 1 ? 'rally' : 'rallies'}
            </button>
          </div>
        }>
        <div className="space-y-6">
          {SECTIONS.map(s => {
            const opts = s.key === 'surface' ? surfaceOpts : options[s.key]
            return (
              <section key={s.key}>
                <h3 className="label">{s.title}</h3>
                {s.key !== 'year' && (opts.length === 0 || (opts.length === 1 && opts[0].value === 'none')) ? (
                  <p className="text-sm text-stone-500">
                    {s.key === 'championship' && 'Import a championship calendar, or tap Edit on a rally to add one.'}
                    {s.key === 'driver' && 'Tap Edit on a rally to set who is driving.'}
                    {s.key === 'status' && 'Tap Edit on a rally to mark it as Interested or Entered.'}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {opts.map(o => (
                      <Chip key={o.value} on={(filters[s.key] || []).includes(o.value)} onClick={() => toggle(s.key, o.value)}
                        dot={s.key === 'surface' && o.value !== 'none' ? surfaceDot(o.value) : null}>
                        {optionLabel(s.key, o, s.none)}
                        <span className="opacity-50 font-semibold">{o.count}</span>
                      </Chip>
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </Sheet>
    </div>
  )
}

const FilterIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
)
