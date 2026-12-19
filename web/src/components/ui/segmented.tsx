import { type ReactNode } from 'react'

import { cn } from '@/lib/utils'

type SegmentedOption<T extends string> = {
  value: T
  label: string
  icon?: ReactNode
}

type SegmentedProps<T extends string> = {
  label: string
  value: T
  options: readonly SegmentedOption<T>[]
  onChange: (value: T) => void
  hideLabels?: boolean
  className?: string
}

export const Segmented = <T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabels = false,
  className,
}: SegmentedProps<T>) => (
  <div role="radiogroup" aria-label={label} className={cn('inline-flex w-fit rounded-[9px] bg-fill p-0.5', className)}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        aria-label={hideLabels ? option.label : undefined}
        title={hideLabels ? option.label : undefined}
        onClick={() => onChange(option.value)}
        className={cn(
          'inline-flex h-8 items-center justify-center gap-1.5 rounded-[7px] px-3 text-[13px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
          option.value === value
            ? 'bg-surface text-label shadow-[0_1px_3px_rgb(0_0_0/0.12),0_1px_1px_rgb(0_0_0/0.04)] dark:bg-fill-strong'
            : 'text-label-2 hover:text-label',
        )}
      >
        {option.icon}
        {hideLabels ? null : option.label}
      </button>
    ))}
  </div>
)
