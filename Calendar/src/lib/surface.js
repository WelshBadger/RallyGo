export const SURFACE = {
  gravel:      { dot: 'bg-amber-500',  label: 'Gravel' },
  tarmac:      { dot: 'bg-blue-500',   label: 'Tarmac' },
  mixed:       { dot: 'bg-teal-500',   label: 'Mixed' },
  road_rally:  { dot: 'bg-violet-500', label: 'Road rally' },
  closed_road: { dot: 'bg-violet-500', label: 'Road rally' },
  snow:        { dot: 'bg-sky-300',    label: 'Snow' },
}
// The choices offered when setting or filtering by surface
export const SURFACE_OPTIONS = ['gravel', 'tarmac', 'mixed', 'road_rally', 'snow']
// closed_road is an older name for road rallies: treat both as one
export const normSurface = (s) => (s === 'closed_road' ? 'road_rally' : s || null)
export const surfaceDot = (s) => (SURFACE[s] || { dot: 'bg-stone-400' }).dot
export const surfaceLabel = (s) => SURFACE[s]?.label || 'Not set'
