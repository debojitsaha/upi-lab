import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type InputProps = ComponentProps<'input'> & {
  label: string
}

export const Input = ({ label, className, ...props }: InputProps) => (
  <label className="flex flex-col gap-1 text-[13px] font-medium text-label-2">
    {label}
    <input
      className={cn(
        'h-10 rounded-[10px] bg-fill px-3 text-[15px] text-label placeholder:text-label-3 focus-visible:outline-2 focus-visible:outline-accent',
        className,
      )}
      {...props}
    />
  </label>
)
