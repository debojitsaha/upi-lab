import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type InputProps = ComponentProps<'input'> & {
  label: string
}

export const Input = ({ label, className, ...props }: InputProps) => (
  <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
    {label}
    <input
      className={cn(
        'h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-emerald-600',
        className,
      )}
      {...props}
    />
  </label>
)
