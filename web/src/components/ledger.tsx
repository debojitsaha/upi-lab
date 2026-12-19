import { WarningIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'

import { type Transaction } from '@/schema/ledger'
import { displayName, formatInr, labelOf, signedAmount } from '@/lib/ledger'
import { cn } from '@/lib/utils'

type LedgerTableProps = {
  rows: Transaction[]
}

const amountClass = (row: Transaction) =>
  row.direction === 'debit' ? 'text-label' : row.direction === 'credit' ? 'text-positive' : 'text-label-2'

const TrapBadge = ({ row }: { row: Transaction }) =>
  row.traps.length > 0 ? (
    <Badge tone="warning" title={row.traps.map(labelOf).join(', ')}>
      <WarningIcon weight="fill" className="size-3" />
      trap
    </Badge>
  ) : null

export const LedgerTable = ({ rows }: LedgerTableProps) =>
  rows.length === 0 ? (
    <div className="rounded-2xl bg-surface px-4 py-10 text-center text-[15px] text-label-2">
      No transactions match these filters.
    </div>
  ) : (
    <section aria-label="Transactions" className="overflow-hidden rounded-2xl bg-surface">
      <ul className="divide-y divide-separator md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="truncate text-[17px]">{displayName(row)}</span>
                <TrapBadge row={row} />
              </div>
              <span className="text-[13px] text-label-2 capitalize">
                {labelOf(row.category)} · {row.bank.toUpperCase()} · {row.date}
              </span>
            </div>
            <span className={cn('shrink-0 text-[17px] tabular-nums', amountClass(row))}>
              {formatInr(signedAmount(row))}
            </span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[15px]">
          <thead className="text-[13px] text-label-2">
            <tr className="border-b border-separator">
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Category</th>
              <th className="px-4 py-2.5 font-medium">Bank</th>
              <th className="px-4 py-2.5 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-separator">
            {rows.map((row) => (
              <tr key={row.id} className="align-top transition-colors hover:bg-fill">
                <td className="px-4 py-3 whitespace-nowrap text-label-2 tabular-nums">{row.date}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{displayName(row)}</span>
                    <TrapBadge row={row} />
                  </div>
                  <p className="mt-1 font-mono text-[12px] break-all text-label-3">{row.narration}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-label-2 capitalize">{labelOf(row.category)}</td>
                <td className="px-4 py-3 text-label-2 uppercase">{row.bank}</td>
                <td className={cn('px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums', amountClass(row))}>
                  {formatInr(signedAmount(row))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
