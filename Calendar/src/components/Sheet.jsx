import { useEffect } from 'react'

// Bottom sheet for phones: slides up over the page, tap outside to close.
export default function Sheet({ open, onClose, title, children, footer, closeLabel = 'Done' }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 sheet-fade" />
      <div className="relative w-full max-w-xl bg-white rounded-t-3xl max-h-[88dvh] flex flex-col sheet-up">
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-stone-100">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} className="text-sm font-bold bg-stone-100 rounded-full px-3 py-1.5">{closeLabel}</button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-4 flex-1">{children}</div>
        {footer && <div className="px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] border-t border-stone-100">{footer}</div>}
      </div>
    </div>
  )
}

export function Chip({ on, onClick, children, dot }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold border transition-colors ${
        on ? 'bg-carbon text-white border-carbon' : 'bg-white text-carbon border-stone-300'}`}>
      {dot && <span className={`w-2 h-2 rounded-full ${dot}`} />}
      {children}
    </button>
  )
}
