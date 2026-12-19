import { Fragment, useState } from 'react'
import { CaretRightIcon, WarningIcon } from '@phosphor-icons/react'
import {
  aggregationFn_sum,
  columnGroupingFeature,
  createColumnHelper,
  createGroupedRowModel,
  createSortedRowModel,
  rowAggregationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'

import { Avatar } from '@/components/avatar'
import { DetailSheet } from '@/components/sheet'

import { type Transaction } from '@/schema/ledger'
import { displayName, formatInr, labelOf, signedAmount } from '@/lib/ledger'
import { cn } from '@/lib/utils'

type ActivityListProps = {
  rows: Transaction[]
}

const mPageDays = 20
const mDayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

const mFeatures = tableFeatures({
  columnGroupingFeature,
  rowAggregationFeature,
  rowSortingFeature,
  groupedRowModel: createGroupedRowModel(),
  sortedRowModel: createSortedRowModel(),
  aggregationFns: { sum: aggregationFn_sum },
  sortFns: { alphanumeric: sortFn_alphanumeric },
})

const mColumnHelper = createColumnHelper<typeof mFeatures, Transaction>()

const mColumns = mColumnHelper.columns([
  mColumnHelper.accessor('date', { sortFn: 'alphanumeric' }),
  mColumnHelper.accessor(signedAmount, { id: 'net', aggregationFn: 'sum' }),
])

const signed = (amount: number) => `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatInr(Math.abs(amount))}`

const amountClass = (row: Transaction) =>
  row.direction === 'credit' ? 'text-positive' : row.direction === 'debit' ? 'text-label' : 'text-label-2'

const ActivityRow = ({ row, onOpen }: { row: Transaction; onOpen: () => void }) => (
  <li>
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-fill focus-visible:bg-fill focus-visible:outline-none"
    >
      <Avatar row={row} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[15px] font-medium">{displayName(row)}</span>
          {row.traps.length > 0 ? (
            <WarningIcon weight="fill" className="size-3.5 shrink-0 text-caution" aria-label="Trap row" />
          ) : null}
        </span>
        <span className="truncate text-[13px] text-label-2 capitalize">
          {labelOf(row.category)} · {row.bank.toUpperCase()}
        </span>
      </span>
      <span className={cn('shrink-0 text-[15px] font-medium tabular-nums', amountClass(row))}>
        {row.direction === 'credit' ? '+' : row.direction === 'debit' ? '−' : ''}
        {formatInr(row.amount)}
      </span>
      <CaretRightIcon className="size-3.5 shrink-0 text-label-3 transition-transform group-hover:translate-x-0.5" />
    </button>
  </li>
)

// TanStack Table does the grouping, sums and sorting; the markup stays a list so it reads like a statement
export const ActivityList = ({ rows }: ActivityListProps) => {
  const [days, setDays] = useState(mPageDays)
  const [openId, setOpenId] = useState<string | null>(null)

  const table = useTable({
    features: mFeatures,
    columns: mColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialState: { grouping: ['date'], sorting: [{ id: 'date', desc: true }] },
  })

  // grouped then sorted: one row per day, newest first, each holding that day's transactions
  const sorted = table.getSortedRowModel().rows
  const visible = sorted.slice(0, days)
  const open = openId === null ? null : (rows.find((row) => row.id === openId) ?? null)

  return rows.length === 0 ? (
    <div className="rounded-2xl bg-surface px-4 py-10 text-center text-[15px] text-label-2">
      No transactions match these filters.
    </div>
  ) : (
    <Fragment>
      <section aria-label="Transactions" className="overflow-clip rounded-2xl bg-surface">
        {visible.map((group) => {
          const date = String(group.getGroupingValue('date'))
          const net = Number(group.getValue('net'))
          return (
            <div key={group.id}>
              <h3 className="sticky top-14 z-10 flex items-baseline justify-between border-b border-separator bg-surface/90 px-4 py-2 backdrop-blur-xl">
                <span className="text-[13px] font-semibold text-label-2">{mDayFormat.format(new Date(`${date}T00:00:00`))}</span>
                <span className={cn('text-[13px] tabular-nums', net > 0 ? 'text-positive' : 'text-label-2')}>{signed(net)}</span>
              </h3>
              <ul className="divide-y divide-separator">
                {group.subRows.map((sub) => (
                  <ActivityRow key={sub.id} row={sub.original} onOpen={() => setOpenId(sub.original.id)} />
                ))}
              </ul>
            </div>
          )
        })}
        {sorted.length > days ? (
          <button
            type="button"
            onClick={() => setDays((current) => current + mPageDays)}
            className="w-full border-t border-separator px-4 py-3 text-[15px] font-medium text-label hover:bg-fill focus-visible:bg-fill focus-visible:outline-none"
          >
            Show earlier days ({sorted.length - days} more)
          </button>
        ) : null}
      </section>
      <DetailSheet row={open} onClose={() => setOpenId(null)} />
    </Fragment>
  )
}
