import { type Transaction } from '@/schema/ledger'
import { categoryTotals, formatInr, labelOf } from '@/lib/ledger'

type TotalsProps = {
  rows: Transaction[]
}

export const Totals = ({ rows }: TotalsProps) => {
  const totals = categoryTotals(rows)

  return totals.length === 0 ? (
    <p className="text-[15px] text-label-2">No debits match these filters.</p>
  ) : (
    <section aria-label="Spend by category" className="flex flex-col gap-2">
      <h2 className="px-1 text-[13px] font-medium text-label-2 uppercase">Spend by category</h2>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {totals.map((item) => (
          <div key={item.category} className="flex shrink-0 flex-col gap-0.5 rounded-2xl bg-surface px-4 py-3">
            <span className="text-[13px] text-label-2 capitalize">{labelOf(item.category)}</span>
            <span className="text-[17px] font-semibold tabular-nums">{formatInr(item.total)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
