import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { CaretDownIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

type PopoverProps = {
  label: ReactNode
  active?: boolean
  align?: 'start' | 'end'
  children: (close: () => void) => ReactNode
}

// a pill that opens a small menu; closes on outside click, Escape or a pick
export const Popover = ({ label, active = false, align = 'start', children }: PopoverProps) => {
  const [open, setOpen] = useState(false)
  const root$ = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const handlePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root$.current?.contains(event.target)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={root$} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring',
          active ? 'bg-label text-canvas' : 'bg-fill text-label hover:bg-fill-strong',
        )}
      >
        {label}
        <CaretDownIcon weight="bold" className={cn('size-3 transition-transform', open ? 'rotate-180' : '')} />
      </button>
      {open ? (
        <div
          id={menuId}
          className={cn(
            'absolute top-11 z-30 max-h-80 min-w-48 overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-[0_12px_40px_rgb(0_0_0/0.18),0_0_0_0.5px_var(--separator)]',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {children(close)}
        </div>
      ) : null}
    </div>
  )
}

type MenuItemProps = {
  selected?: boolean
  onSelect: () => void
  children: ReactNode
  hint?: ReactNode
}

export const MenuItem = ({ selected = false, onSelect, children, hint }: MenuItemProps) => (
  <button
    type="button"
    role="menuitemradio"
    aria-checked={selected}
    onClick={onSelect}
    className={cn(
      'flex w-full items-center justify-between gap-4 rounded-[10px] px-3 py-2 text-left text-[14px] capitalize transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-ring',
      selected ? 'font-semibold text-label' : 'text-label',
    )}
  >
    <span>{children}</span>
    {hint === undefined ? null : <span className="text-[12px] text-label-3 tabular-nums">{hint}</span>}
  </button>
)
