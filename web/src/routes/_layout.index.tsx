import { useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { Filters } from '@/components/filters'
import { LedgerTable } from '@/components/ledger'
import { Totals } from '@/components/totals'

import { useFiltersStore } from '@/stores/filters'
import { mLedger } from '@/lib/data'
import { filterLedger } from '@/lib/ledger'

export const Route = createFileRoute('/_layout/')({
  component: LedgerRoute,
})

function LedgerRoute() {
  const filters = useFiltersStore((state) => state.filters)
  const rows = useMemo(() => filterLedger(mLedger, filters), [filters])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold">Ledger</h1>
        <span className="text-sm text-zinc-500 tabular-nums">
          {rows.length} of {mLedger.length} transactions
        </span>
      </div>
      <Filters />
      <Totals rows={rows} />
      <LedgerTable rows={rows} />
    </div>
  )
}
