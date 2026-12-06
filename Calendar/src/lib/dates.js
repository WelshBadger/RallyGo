// Local-time YYYY-MM-DD (toISOString would shift the day during BST)
export function toISO(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export const todayISO = () => toISO(new Date())

function parse(iso) { return new Date(iso + 'T00:00:00') }

export function daysUntil(iso) {
  const today = parse(todayISO())
  return Math.round((parse(iso) - today) / 86400000)
}

export function countdownLabel(start, end) {
  const d = daysUntil(start)
  if (d > 1) return `${d} days to go`
  if (d === 1) return 'Tomorrow'
  if (d === 0) return 'Today'
  if (end && daysUntil(end) >= 0) return 'Happening now'
  return null
}

export function formatRange(start, end) {
  if (!start) return 'Date to be confirmed'
  const s = parse(start)
  const long = { day: 'numeric', month: 'long', year: 'numeric' }
  if (!end || end === start) return s.toLocaleDateString('en-GB', { weekday: 'short', ...long })
  const e = parse(end)
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()}–${e.toLocaleDateString('en-GB', long)}`
  }
  return `${s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('en-GB', long)}`
}

export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

// Day cells for a month, Monday first, with leading blanks
export function buildMonthDays(year, month) {
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = Array(startOffset).fill(null)
  for (let d = 1; d <= daysInMonth; d++) days.push(toISO(new Date(year, month, d)))
  return days
}

export const onDay = (r, day) => !!r.date && day >= r.date && day <= (r.end_date || r.date)
