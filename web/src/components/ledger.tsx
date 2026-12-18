import { WarningIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'

import { type Transaction } from '@/schema/ledger'
import { displayName, formatInr, labelOf, signedAmount } from '@/lib/ledger'
import { cn } from '@/lib/utils'

type LedgerTableProps = {
  rows: Transaction[]
}

export const LedgerTable = ({ rows }: LedgerTableProps) => {
  const amountClass = (row: Transaction) =>
    row.direction === 'debit'
      ? 'text-rose-600'
      : row.direction === 'credit'
        ? 'text-emerald-600'
        : 'text-zinc-500'

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500 uppercase">
          <tr>
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Bank</th>
            <th className="px-4 py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                No transactions match these filters.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="align-top hover:bg-zinc-50">
                <td className="px-4 py-3 whitespace-nowrap text-zinc-600 tabular-nums">{row.date}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{displayName(row)}</span>
                    {row.traps.length > 0 ? (
                      <Badge tone="warning" title={row.traps.map(labelOf).join(', ')}>
                        <WarningIcon className="size-3" />
                        trap
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 font-mono text-xs break-all text-zinc-400">{row.narration}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-zinc-600 capitalize">{labelOf(row.category)}</td>
                <td className="px-4 py-3 text-zinc-600 uppercase">{row.bank}</td>
                <td className={cn('px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums', amountClass(row))}>
                  {formatInr(signedAmount(row))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
