import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Sheet, { Chip } from './Sheet'
import { EVENT_KINDS, deleteClubEvent, saveClubEvent } from '../lib/clubs'
import { SURFACE_OPTIONS, surfaceDot, surfaceLabel } from '../lib/surface'

const BLANK = { name: '', kind: 'rally', date: '', end_date: '', location: '', details: '', link_url: '', surface: null, cancelled: false }

// Add or edit one club / championship event. event = {} for a new one.
export default function ClubEventSheet({ clubId, event, onClose, onSaved, onDeleted }) {
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (event) setForm({ ...BLANK, ...Object.fromEntries(Object.entries(event).map(([k, v]) => [k, v ?? BLANK[k]])) })
  }, [event])

  if (!event) return null
  const isNew = !event.id
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function save(e) {
    e?.preventDefault()
    if (!form.name.trim()) { toast.error('Give the event a name'); return }
    if (form.end_date && form.date && form.end_date < form.date) { toast.error('The end date is before the start date'); return }
    setSaving(true)
    try {
      const saved = await saveClubEvent(clubId, form)
      toast.success(isNew ? 'Event added' : 'Saved')
      onSaved(saved, isNew)
      onClose()
    } catch (err) {
      toast.error(err.message || "Couldn't save. Check your signal.")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${event.name}? Members who added it keep their own copy.`)) return
    setSaving(true)
    try {
      await deleteClubEvent(event.id)
      toast.success('Event deleted')
      onDeleted(event.id)
      onClose()
    } catch (err) {
      toast.error(err.message || "Couldn't delete. Check your signal.")
      setSaving(false)
    }
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? 'Add an event' : 'Edit event'} closeLabel="Cancel"
      footer={
        <button type="button" onClick={save} disabled={saving} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
          {saving ? 'Saving…' : isNew ? 'Add event' : 'Save'}
        </button>
      }>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="ce-name">Event name</label>
          <input id="ce-name" className="field" value={form.name} onChange={set('name')} placeholder="e.g. Round 3, Winter autotest, Prize giving" />
        </div>
        <div>
          <label className="label" htmlFor="ce-kind">Type</label>
          <select id="ce-kind" className="field" value={form.kind} onChange={set('kind')}>
            {EVENT_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="ce-date">Start date</label>
            <input id="ce-date" type="date" className="field" value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className="label" htmlFor="ce-end">End date</label>
            <input id="ce-end" type="date" className="field" value={form.end_date} min={form.date || undefined} onChange={set('end_date')} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="ce-loc">Place</label>
          <input id="ce-loc" className="field" value={form.location} onChange={set('location')} placeholder="Optional" />
        </div>
        <div>
          <span className="label">Surface</span>
          <div className="flex flex-wrap gap-2">
            {SURFACE_OPTIONS.map(s => (
              <Chip key={s} on={form.surface === s} dot={surfaceDot(s)}
                onClick={() => setForm(f => ({ ...f, surface: f.surface === s ? null : s }))}>{surfaceLabel(s)}</Chip>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="ce-details">Details for members</label>
          <textarea id="ce-details" rows={3} className="field" value={form.details} onChange={set('details')} placeholder="Entry info, start time, who to contact…" />
        </div>
        <div>
          <label className="label" htmlFor="ce-link">Link</label>
          <input id="ce-link" type="url" inputMode="url" className="field" value={form.link_url} onChange={set('link_url')} placeholder="https://… regs, entry form or event page" />
        </div>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={form.cancelled} onChange={e => setForm(f => ({ ...f, cancelled: e.target.checked }))} className="w-5 h-5 accent-orange" />
            Cancelled (members see it crossed out)
          </label>
        )}
        {!isNew && (
          <button type="button" onClick={remove} disabled={saving} className="text-sm font-bold text-red-600 disabled:opacity-50">Delete this event</button>
        )}
      </form>
    </Sheet>
  )
}
