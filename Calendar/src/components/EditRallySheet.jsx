import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Sheet, { Chip } from './Sheet'
import { SURFACE_OPTIONS, normSurface, surfaceDot, surfaceLabel } from '../lib/surface'
import { STATUS, champKey, mergeChampionships } from '../lib/filters'
import { updateRallyDetails } from '../lib/rallies'

// Set the details the season filters use: surface, championships, driver
// and whether you've entered. Saved on the rally's Logistics pack.
export default function EditRallySheet({ rally, allRallies, onClose, onSaved }) {
  const [form, setForm] = useState(null)
  const [newChamp, setNewChamp] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!rally) return
    setForm({
      surface: normSurface(rally.surface),
      championships: rally.championships,
      driver: rally.driver || '',
      entryStatus: rally.entryStatus,
    })
    setNewChamp('')
  }, [rally])

  if (!rally || !form) return null

  const knownChamps = mergeChampionships(...allRallies.map(r => r.championships))
    .filter(c => !form.championships.some(x => champKey(x) === champKey(c)))
  const knownDrivers = [...new Set(allRallies.map(r => r.driver).filter(Boolean))]
    .filter(d => d !== form.driver)

  const set = (patch) => setForm(f => ({ ...f, ...patch }))
  const addChamp = (name) => {
    const n = name.trim()
    if (n) set({ championships: mergeChampionships(form.championships, [n]) })
    setNewChamp('')
  }

  async function save() {
    setSaving(true)
    const championships = newChamp.trim() ? mergeChampionships(form.championships, [newChamp]) : form.championships
    try {
      await updateRallyDetails(rally.packId, { ...form, championships })
      onSaved({ ...rally, ...form, championships, driver: form.driver.trim() || null })
      toast.success('Saved')
      onClose()
    } catch (err) {
      toast.error(err.message || "Couldn't save. Check your signal.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open onClose={onClose} title={rally.name} closeLabel="Cancel"
      footer={
        <button type="button" onClick={save} disabled={saving} className="pill-btn w-full bg-carbon text-orange disabled:opacity-50">
          {saving ? 'Saving…' : 'Save'}
        </button>
      }>
      <div className="space-y-6">
        <section>
          <h3 className="label">Entry</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(STATUS).map(([k, label]) => (
              <Chip key={k} on={form.entryStatus === k} onClick={() => set({ entryStatus: form.entryStatus === k ? null : k })}>{label}</Chip>
            ))}
          </div>
        </section>

        <section>
          <h3 className="label">Surface</h3>
          <div className="flex flex-wrap gap-2">
            {SURFACE_OPTIONS.map(s => (
              <Chip key={s} on={form.surface === s} dot={surfaceDot(s)} onClick={() => set({ surface: form.surface === s ? null : s })}>
                {surfaceLabel(s)}
              </Chip>
            ))}
          </div>
        </section>

        <section>
          <h3 className="label">Championships</h3>
          {form.championships.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {form.championships.map(c => (
                <button key={c} type="button" onClick={() => set({ championships: form.championships.filter(x => x !== c) })}
                  aria-label={`Remove ${c}`}
                  className="inline-flex items-center gap-1.5 rounded-full pl-3.5 pr-2.5 py-2 text-sm font-bold bg-carbon text-white">
                  {c} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}
          {knownChamps.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {knownChamps.map(c => <Chip key={c} onClick={() => addChamp(c)}>+ {c}</Chip>)}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); addChamp(newChamp) }} className="flex gap-2">
            <input className="field" value={newChamp} onChange={e => setNewChamp(e.target.value)}
              placeholder="Add a championship" enterKeyHint="done" />
            <button type="submit" disabled={!newChamp.trim()} className="pill-btn bg-stone-100 text-carbon disabled:opacity-40">Add</button>
          </form>
        </section>

        <section>
          <label className="label" htmlFor="edit-driver">Driver</label>
          <input id="edit-driver" className="field" value={form.driver} onChange={e => set({ driver: e.target.value })}
            placeholder="Who's driving?" autoComplete="off" />
          {knownDrivers.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {knownDrivers.map(d => <Chip key={d} onClick={() => set({ driver: d })}>{d}</Chip>)}
            </div>
          )}
        </section>
      </div>
    </Sheet>
  )
}
