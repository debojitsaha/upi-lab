import { type VariantProps, cva } from 'class-variance-authority'
import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

const mButtonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-[10px] text-[15px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
  {
    variants: {
      variant: {
        primary: 'bg-label text-canvas hover:opacity-85',
        outline: 'bg-fill text-label hover:bg-fill-strong',
        ghost: 'text-label-2 hover:bg-fill hover:text-label',
      },
      size: {
        sm: 'h-8 px-3 text-[13px] font-medium',
        md: 'h-10 px-4',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof mButtonVariants>

export const Button = ({ className, variant, size, type = 'button', ...props }: ButtonProps) => (
  <button type={type} className={cn(mButtonVariants({ variant, size }), className)} {...props} />
)
