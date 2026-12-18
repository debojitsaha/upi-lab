import { type Transaction } from '@/schema/ledger'
import { categoryTotals, formatInr, labelOf } from '@/lib/ledger'

type TotalsProps = {
  rows: Transaction[]
}

export const Totals = ({ rows }: TotalsProps) => {
  const totals = categoryTotals(rows)

  return totals.length === 0 ? (
    <p className="text-sm text-zinc-500">No debits match these filters.</p>
  ) : (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {totals.map((item) => (
        <div
          key={item.category}
          className="flex shrink-0 flex-col rounded-lg border border-zinc-200 bg-white px-3 py-2"
        >
          <span className="text-xs text-zinc-500 capitalize">{labelOf(item.category)}</span>
          <span className="text-sm font-semibold tabular-nums">{formatInr(item.total)}</span>
        </div>
      ))}
    </div>
  )
}
