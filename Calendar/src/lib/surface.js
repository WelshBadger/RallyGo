export const SURFACE = {
  gravel:      { dot: 'bg-amber-500',  label: 'Gravel' },
  tarmac:      { dot: 'bg-blue-500',   label: 'Tarmac' },
  road_rally:  { dot: 'bg-violet-500', label: 'Road rally' },
  closed_road: { dot: 'bg-violet-500', label: 'Road rally' },
  mixed:       { dot: 'bg-amber-500',  label: 'Gravel' },
}
export const surfaceDot = (s) => (SURFACE[s] || { dot: 'bg-stone-400' }).dot
