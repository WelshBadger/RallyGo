import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { addFromCalendar, addOwnRally, loadMyRallies } from '../lib/rallies'
import { extractCalendarFile, isAccepted, matchEvent, roundNotes, searchCalendar, MAX_PDF_MB } from '../lib/pdfImport'
import { formatRange, todayISO } from '../lib/dates'
import { SURFACE_OPTIONS, surfaceDot, surfaceLabel } from '../lib/surface'
import { cleanChampionship } from '../lib/filters'
import { Chevron } from '../components/Icons'

// Find a championship's calendar, either by searching the web (championship or rally name + year)
// or by uploading the PDF, photo or screenshot. Review the rounds found, then add the ones you
// want. Nothing is saved until you press Add.
export default function ImportPdfPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [events, setEvents] = useState([])
  const [mine, setMine] = useState([])
  const [stage, setStage] = useState('pick') // pick | reading | review | saving
  const [fileName, setFileName] = useState('')
  const [mode, setMode] = useState('search') // search | file: how the current result was found
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('')
  const [meta, setMeta] = useState({ championship: null, season: null, sources: [], message: null })
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(null)
  const [driver, setDriver] = useState('')

  useEffect(() => {
    loadMyRallies(user.id)
      .then(({ events, rallies }) => { setEvents(events); setMine(rallies) })
      .catch(() => {})
  }, [user.id])

  const onCalendar = (round, match) => mine.some(r => !r.shared && (
    (match && ((match.rally_id && r.rallyId === match.rally_id) || r.calendarEventId === match.id)) ||
    (r.isCustom && r.name.toLowerCase() === round.name.toLowerCase() && r.date === round.date)
  ))

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!isAccepted(file)) { toast.error('Please choose a PDF or a photo'); return }
    setFileName(file.name)
    setMode('file')
    setStage('reading')
    try {
      const result = await extractCalendarFile(file)
      if (!result.events?.length) {
        toast.error("Couldn't find any rallies in that file")
        setStage('pick')
        return
      }
      showResult(result)
    } catch (err) {
      toast.error(err.message || 'Could not read that file')
      setStage('pick')
    }
  }

  async function onSearch(e) {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 3) { toast.error('Type a championship or rally name'); return }
    if (!/^\d{4}$/.test(year)) { toast.error('Enter the year, e.g. 2027'); return }
    setMode('search')
    setStage('reading')
    try {
      const result = await searchCalendar(q, year)
      if (!result.events?.length) {
        toast.error(result.message || `Couldn't find ${q} for ${year}. Try the full name, or upload the calendar.`, { duration: 7000 })
        setStage('pick')
        return
      }
      showResult(result)
    } catch (err) {
      toast.error(err.message || 'Search failed. Try again.')
      setStage('pick')
    }
  }

  function showResult(result) {
    const today = todayISO()
    setMeta({ championship: result.championship, season: result.season, sources: result.sources || [], message: result.message || null })
    setRows(result.events.map((round, i) => {
      const match = matchEvent(round, events)
      const have = onCalendar(round, match)
      const past = round.date && (round.end_date || round.date) < today
      return { id: i, round, match, have, past, selected: !have && !past }
    }))
    setEditing(null)
    setStage('review')
  }

  const years = useMemo(() => { const y = new Date().getFullYear(); return [y, y + 1] }, [])

  const update = (id, patch) => setRows(rs => rs.map(r => {
    if (r.id !== id) return r
    const round = { ...r.round, ...patch }
    const match = matchEvent(round, events)
    return { ...r, round, match, have: onCalendar(round, match) }
  }))
  const toggle = (id) => setRows(rs => rs.map(r => (r.id === id && !r.have ? { ...r, selected: !r.selected } : r)))

  const chosen = useMemo(() => rows.filter(r => r.selected && !r.have), [rows])
  const allOn = chosen.length > 0 && chosen.length === rows.filter(r => !r.have).length
  const setAll = (on) => setRows(rs => rs.map(r => (r.have ? r : { ...r, selected: on })))

  async function addChosen() {
    for (const r of chosen) {
      if (!r.round.name?.trim()) { toast.error('Every rally needs a name'); return }
      if (r.round.end_date && r.round.date && r.round.end_date < r.round.date) { toast.error(`${r.round.name}: end date is before the start date`); return }
    }
    setStage('saving')
    let added = 0
    const failed = []
    const champ = cleanChampionship(meta.championship)
    for (const r of chosen) {
      const notes = roundNotes(r.round, meta)
      // Tag every round with the championship so the season can be filtered by it.
      // Surface only needs saving when RallyGo doesn't already know it.
      const extra = {
        notes,
        championships: champ ? [champ] : [],
        surface: r.match?.surface && r.match.surface === r.round.surface ? null : r.round.surface,
        driver: driver.trim() || null,
      }
      try {
        if (r.match) await addFromCalendar(user.id, r.match, extra)
        else await addOwnRally(user.id, { ...r.round, ...extra })
        added++
      } catch {
        failed.push(r.round.name)
      }
    }
    if (failed.length) {
      toast.error(`Couldn't add ${failed.join(', ')}. Check your signal and try again.`)
      setRows(rs => rs.map(r => (r.selected && !failed.includes(r.round.name) ? { ...r, have: true, selected: false } : r)))
      setStage('review')
      return
    }
    toast.success(`${added} ${added === 1 ? 'rally' : 'rallies'} added`)
    navigate('/')
  }

  return (
    <div className="min-h-dvh pb-28">
      <header className="hero">
        <Link to="/add" className="inline-flex items-center gap-1.5 text-sm font-bold bg-carbon/10 rounded-full pl-2 pr-3 py-1.5">
          <Chevron dir="left" /> Add a rally
        </Link>
        <h1 className="display text-[clamp(2.4rem,12vw,3.8rem)] mt-4">Find a championship</h1>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-4">
        <input ref={fileRef} type="file" accept="application/pdf,.pdf,image/*,.heic,.heif" className="hidden" onChange={onFile} />

        {stage === 'pick' && (
          <>
            <form onSubmit={onSearch} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold leading-tight">Search for it</h2>
                <p className="text-sm text-stone-600 mt-1">
                  Type a championship or a rally and the year. We'll look it up online and show you the dates to check before anything goes on your calendar.
                </p>
              </div>
              <div>
                <label className="label" htmlFor="q">Championship or rally</label>
                <input id="q" className="field" value={query} onChange={e => setQuery(e.target.value)}
                  placeholder="e.g. BTRDA Rally Championship" autoComplete="off" enterKeyHint="search" required />
              </div>
              <div>
                <label className="label" htmlFor="y">Year</label>
                <div className="flex gap-2">
                  {years.map(y => (
                    <button key={y} type="button" onClick={() => setYear(String(y))}
                      className={`rounded-full px-4 py-2 text-sm font-bold border ${year === String(y) ? 'bg-carbon text-orange border-carbon' : 'bg-white border-stone-300'}`}>{y}</button>
                  ))}
                  <input id="y" className="field !w-auto flex-1 min-w-0" inputMode="numeric" maxLength={4} placeholder="Other"
                    value={years.map(String).includes(year) ? '' : year} onChange={e => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} />
                </div>
              </div>
              <button type="submit" className="pill-btn w-full bg-carbon text-orange">Search</button>
            </form>

            <div className="flex items-center gap-3 my-5 text-xs font-bold text-stone-400 uppercase tracking-wider">
              <span className="flex-1 h-px bg-stone-300" />or<span className="flex-1 h-px bg-stone-300" />
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold leading-tight">Upload the calendar</h2>
                <p className="text-sm text-stone-600 mt-1">
                  A PDF, or a photo or screenshot of it (a Facebook post is fine). We'll pull out each round with its dates, venue and entry deadlines.
                </p>
              </div>
              <button onClick={() => fileRef.current?.click()} className="pill-btn w-full bg-stone-200 text-carbon">
                Choose a PDF or photo
              </button>
              <p className="text-xs text-stone-500">PDFs up to {MAX_PDF_MB} MB. Rounds that are already on the RallyGo calendar are linked to their full rally info.</p>
            </div>
          </>
        )}

        {stage === 'reading' && (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-3">
            <div className="mx-auto w-9 h-9 rounded-full border-4 border-orange border-t-transparent animate-spin" />
            <p className="font-bold truncate">{mode === 'search' ? `Searching for ${query.trim()} ${year}…` : `Reading ${fileName || 'your calendar'}…`}</p>
            <p className="text-sm text-stone-500">{mode === 'search' ? 'Checking the championship and club websites. This can take up to a minute.' : 'This usually takes 20 to 40 seconds.'}</p>
          </div>
        )}

        {(stage === 'review' || stage === 'saving') && (
          <>
            <div className="mb-4 pt-8">
              <p className="label !mb-1 truncate">{mode === 'search' ? 'Found online' : `Found in ${fileName}`}</p>
              <h2 className="text-xl font-extrabold leading-tight">
                {[meta.championship, meta.season && !meta.championship?.includes(meta.season) ? meta.season : null].filter(Boolean).join(' ') || 'Championship calendar'}
              </h2>
              <div className="flex items-center justify-between mt-1 text-sm">
                <span className="text-stone-500">{rows.length} {rows.length === 1 ? (mode === 'search' ? 'event' : 'round') : (mode === 'search' ? 'events' : 'rounds')}. Check the details, then add.</span>
                <button className="font-bold underline" onClick={() => setAll(!allOn)}>{allOn ? 'Select none' : 'Select all'}</button>
              </div>
            </div>

            {mode === 'search' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 text-sm text-amber-900 space-y-1.5">
                {meta.message && <p className="font-semibold">{meta.message}</p>}
                <p>Found by AI from the web, so please check the dates against the official calendar before you add them. Tap Edit on any event to fix it.</p>
                {meta.sources.length > 0 && (
                  <ul className="space-y-0.5">
                    {meta.sources.map(s => (
                      <li key={s.url} className="truncate">
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-bold underline">{s.title}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="bg-white border border-stone-200 rounded-xl p-3 mb-3">
              <label className="label" htmlFor="imp-driver">Driver (optional)</label>
              <input id="imp-driver" className="field" value={driver} onChange={e => setDriver(e.target.value)}
                placeholder="Who's driving these rounds?" autoComplete="off" />
              <p className="text-xs text-stone-500 mt-1.5">Lets you filter your season by driver. You can change it per rally later.</p>
            </div>

            <ul className="space-y-2">
              {rows.map(r => (
                <RoundRow key={r.id} row={r} editing={editing === r.id}
                  onToggle={() => toggle(r.id)}
                  onEdit={() => setEditing(editing === r.id ? null : r.id)}
                  onChange={(patch) => update(r.id, patch)} />
              ))}
            </ul>

            <button onClick={() => (mode === 'search' ? setStage('pick') : fileRef.current?.click())} disabled={stage === 'saving'}
              className="mt-4 text-sm font-bold text-stone-500 underline">{mode === 'search' ? 'Search again' : 'Try a different file'}</button>
          </>
        )}
      </main>

      {(stage === 'review' || stage === 'saving') && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-stone-200 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <div className="max-w-xl mx-auto">
            <button onClick={addChosen} disabled={!chosen.length || stage === 'saving'}
              className="pill-btn w-full bg-carbon text-orange disabled:opacity-40">
              {stage === 'saving' ? 'Adding…' : chosen.length ? `Add ${chosen.length} ${chosen.length === 1 ? 'rally' : 'rallies'} to my calendar` : 'Select rallies to add'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function RoundRow({ row, editing, onToggle, onEdit, onChange }) {
  const { round, match, have, past, selected } = row
  const fmt = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const set = (k) => (e) => onChange({ [k]: e.target.value || null })

  return (
    <li className={`bg-white border rounded-xl p-3 ${selected ? 'border-carbon' : 'border-stone-200'} ${have ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={selected} disabled={have} onChange={onToggle}
          aria-label={`Add ${round.name}`} className="mt-1 w-5 h-5 accent-[#2b2b2b] flex-shrink-0" />
        <button type="button" onClick={onToggle} disabled={have} className="flex-1 min-w-0 text-left">
          <p className="font-bold leading-snug">
            {round.round && <span className="text-stone-400 font-semibold mr-1.5">{/^\d+$/.test(round.round) ? `R${round.round}` : round.round}</span>}
            {round.name}
          </p>
          <p className="text-sm text-stone-500 flex items-center gap-1.5">
            {(match?.surface || round.surface) && <span className={`w-2 h-2 rounded-full ${surfaceDot(match?.surface || round.surface)}`} />}
            {formatRange(round.date, round.end_date)}{round.location && ` · ${round.location}`}
          </p>
          {(round.entries_open || round.entries_close) && (
            <p className="text-xs text-stone-500 mt-0.5">
              {round.entries_open && `Entries open ${fmt(round.entries_open)}`}
              {round.entries_open && round.entries_close && ' · '}
              {round.entries_close && <span className="font-semibold text-carbon">Entries close {fmt(round.entries_close)}</span>}
            </p>
          )}
          {round.notes && <p className="text-xs text-stone-400 mt-0.5">{round.notes}</p>}
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {have && <Tag>On your calendar</Tag>}
            {!have && match && <Tag tone="orange">On RallyGo: links to rally info</Tag>}
            {!have && past && <Tag>Already happened</Tag>}
            {!round.date && <Tag>Date to be confirmed</Tag>}
          </div>
        </button>
        {!have && (
          <button type="button" onClick={onEdit} className="text-xs font-bold text-stone-500 underline flex-shrink-0 mt-1">
            {editing ? 'Done' : 'Edit'}
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-3 pt-3 border-t border-stone-100 space-y-3">
          <div>
            <label className="label" htmlFor={`n${row.id}`}>Rally name</label>
            <input id={`n${row.id}`} className="field" value={round.name || ''} onChange={set('name')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor={`d${row.id}`}>Start date</label>
              <input id={`d${row.id}`} type="date" className="field" value={round.date || ''} onChange={set('date')} />
            </div>
            <div>
              <label className="label" htmlFor={`e${row.id}`}>End date</label>
              <input id={`e${row.id}`} type="date" className="field" value={round.end_date || ''} min={round.date || undefined} onChange={set('end_date')} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor={`l${row.id}`}>Location</label>
            <input id={`l${row.id}`} className="field" value={round.location || ''} onChange={set('location')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor={`o${row.id}`}>Entries open</label>
              <input id={`o${row.id}`} type="date" className="field" value={round.entries_open || ''} onChange={set('entries_open')} />
            </div>
            <div>
              <label className="label" htmlFor={`c${row.id}`}>Entries close</label>
              <input id={`c${row.id}`} type="date" className="field" value={round.entries_close || ''} onChange={set('entries_close')} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor={`s${row.id}`}>Surface</label>
            <select id={`s${row.id}`} className="field" value={round.surface || ''} onChange={set('surface')}>
              <option value="">Not set</option>
              {SURFACE_OPTIONS.map(s => <option key={s} value={s}>{surfaceLabel(s)}</option>)}
            </select>
          </div>
          {match && <p className="text-xs text-stone-500">Matched to <b>{match.name}</b> on the RallyGo calendar, so it will link to the full rally info.</p>}
        </div>
      )}
    </li>
  )
}

function Tag({ children, tone }) {
  return (
    <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${tone === 'orange' ? 'bg-orange/20 text-carbon' : 'bg-stone-100 text-stone-500'}`}>
      {children}
    </span>
  )
}
