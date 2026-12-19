import { type VariantProps, cva } from 'class-variance-authority'
import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

const mBadgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold',
  {
    variants: {
      tone: {
        neutral: 'bg-fill text-label-2',
        success: 'bg-accent-soft text-positive',
        warning: 'bg-caution-soft text-caution',
        danger: 'bg-negative-soft text-negative',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof mBadgeVariants>

export const Badge = ({ className, tone, ...props }: BadgeProps) => (
  <span className={cn(mBadgeVariants({ tone }), className)} {...props} />
)
