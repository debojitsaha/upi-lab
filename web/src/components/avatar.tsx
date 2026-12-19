import { type Transaction } from '@/schema/ledger'
import { categoryColor } from '@/lib/category'
import { displayName } from '@/lib/ledger'
import { cn } from '@/lib/utils'

type AvatarProps = {
  row: Transaction
  size?: 'md' | 'lg'
}

// the first letter on a soft wash of the category colour; text stays label so every slot reads
export const Avatar = ({ row, size = 'md' }: AvatarProps) => (
  <span
    aria-hidden="true"
    className={cn(
      'grid shrink-0 place-items-center rounded-full font-semibold text-label uppercase',
      size === 'lg' ? 'size-11 text-[17px]' : 'size-9 text-[15px]',
    )}
    style={{ background: `color-mix(in oklab, ${categoryColor(row.category)} 22%, transparent)` }}
  >
    {displayName(row).slice(0, 1)}
  </span>
)
