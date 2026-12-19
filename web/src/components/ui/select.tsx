import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type SelectProps = ComponentProps<'select'> & {
  label: string
}

export const Select = ({ label, className, children, ...props }: SelectProps) => (
  <label className="flex flex-col gap-1 text-[13px] font-medium text-label-2">
    {label}
    <select
      className={cn(
        'h-10 rounded-[10px] bg-fill px-2.5 text-[15px] text-label focus-visible:outline-2 focus-visible:outline-accent',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  </label>
)
