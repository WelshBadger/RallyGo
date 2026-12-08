import { normSurface } from './surface'

// Season filters. Each key holds the values picked; empty means "any".
// "none" stands for rallies where that field hasn't been set yet.
export const EMPTY_FILTERS = { surface: [], championship: [], driver: [], status: [] }
const KEY = 'seasonFilters:v1'

export function loadFilters() {
  try { return { ...EMPTY_FILTERS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return EMPTY_FILTERS }
}
export function saveFilters(f) {
  try { localStorage.setItem(KEY, JSON.stringify(f)) } catch {}
}

export const activeCount = (f) => Object.values(f).reduce((n, v) => n + v.length, 0)

const fieldValues = {
  surface: (r) => [normSurface(r.surface) || 'none'],
  championship: (r) => (r.championships.length ? r.championships.map(champKey) : ['none']),
  driver: (r) => [r.driver || 'none'],
  status: (r) => [r.entryStatus || 'none'],
}

export function applyFilters(rallies, f) {
  return rallies.filter(r => Object.entries(fieldValues).every(([k, get]) =>
    !f[k]?.length || get(r).some(v => f[k].includes(v))))
}

// Options for each filter, built from the rallies on the calendar, with counts.
export function filterOptions(rallies) {
  const champNames = new Map()
  for (const r of rallies) for (const c of r.championships) if (!champNames.has(champKey(c))) champNames.set(champKey(c), c)
  const out = {}
  for (const [k, get] of Object.entries(fieldValues)) {
    const counts = new Map()
    for (const r of rallies) for (const v of new Set(get(r))) counts.set(v, (counts.get(v) || 0) + 1)
    out[k] = [...counts.entries()]
      .sort((a, b) => (a[0] === 'none') - (b[0] === 'none') || b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
      .map(([value, count]) => ({ value, count, label: k === 'championship' ? champNames.get(value) : undefined }))
  }
  return out
}

// Championship name from an import, without the season year
export const cleanChampionship = (s) => (s || '').replace(/\s*\b(19|20)\d{2}(\/\d{2,4})?\b\s*/g, ' ').replace(/\s+/g, ' ').trim() || null

export const STATUS = {
  interested: 'Interested',
  entered: 'Entered',
}

// Championship names come from PDFs and the RallyGo calendar in slightly
// different forms; compare them loosely so "BTRDA Rally 2027" = "btrda rally".
export const champKey = (s) => s.toLowerCase().replace(/\b(19|20)\d{2}\b/g, '').replace(/\bchampionship\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
export function mergeChampionships(...lists) {
  const seen = new Map()
  for (const list of lists) for (const c of list || []) {
    const name = c?.trim()
    if (name && !seen.has(champKey(name))) seen.set(champKey(name), name)
  }
  return [...seen.values()]
}
