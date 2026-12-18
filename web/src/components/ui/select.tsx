import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type SelectProps = ComponentProps<'select'> & {
  label: string
}

export const Select = ({ label, className, children, ...props }: SelectProps) => (
  <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
    {label}
    <select
      className={cn(
        'h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-emerald-600',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  </label>
)
