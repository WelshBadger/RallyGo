import { useMemo, useState } from 'react'
import { MONTHS, buildMonthDays, onDay, todayISO } from '../lib/dates'
import { surfaceDot } from '../lib/surface'
import { Chevron } from './Icons'
import RallyRow from './RallyRow'

const DAY_HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

export default function MonthGrid({ rallies, onEdit }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selected, setSelected] = useState(null)
  const today = todayISO()

  const days = useMemo(() => buildMonthDays(year, month), [year, month])
  const first = days.find(Boolean)
  const last = days[days.length - 1]
  const monthRallies = rallies.filter(r => r.date && r.date <= last && (r.end_date || r.date) >= first)
  const list = selected ? monthRallies.filter(r => onDay(r, selected)) : monthRallies

  function change(delta) {
    const d = new Date(year, month + delta, 1)
    setYear(d.getFullYear()); setMonth(d.getMonth()); setSelected(null)
  }

  return (
    <div>
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="flex items-center justify-between px-2 py-2 border-b border-stone-100">
          <button onClick={() => change(-1)} aria-label="Previous month" className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-stone-100"><Chevron dir="left" /></button>
          <span className="font-bold">{MONTHS[month]} {year}</span>
          <button onClick={() => change(1)} aria-label="Next month" className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-stone-100"><Chevron /></button>
        </div>
        <div className="px-2 pb-2">
          <div className="grid grid-cols-7">
            {DAY_HEADERS.map(d => <div key={d} className="py-1.5 text-center text-[10px] font-semibold text-stone-400 uppercase">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {days.map((day, i) => {
              if (!day) return <div key={i} />
              const dayRallies = monthRallies.filter(r => onDay(r, day))
              const has = dayRallies.length > 0
              return (
                <button key={day} type="button" disabled={!has}
                  onClick={() => setSelected(s => (s === day ? null : day))}
                  className={`h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg ${day === selected ? 'bg-orange/20' : has ? 'hover:bg-stone-100' : ''}`}>
                  <span className={`w-7 h-7 flex items-center justify-center rounded-full text-sm ${
                    day === today ? 'bg-orange text-carbon font-bold' : has ? 'font-bold' : 'text-stone-400'}`}>
                    {Number(day.slice(8))}
                  </span>
                  <span className="flex gap-0.5 h-1.5">
                    {dayRallies.slice(0, 3).map(r => <span key={r.key} className={`w-1.5 h-1.5 rounded-full ${surfaceDot(r.surface)} ${r.cancelled ? 'opacity-30' : ''}`} />)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="space-y-3 mt-4">
        {list.length === 0
          ? <p className="text-center text-stone-500 text-sm py-6">No rallies {selected ? 'on this day' : 'this month'}.</p>
          : list.map(r => <RallyRow key={r.key} rally={r} past={(r.end_date || r.date) < today} onEdit={onEdit} />)}
      </div>
    </div>
  )
}
