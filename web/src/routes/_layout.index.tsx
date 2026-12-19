import { useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { PageHeader } from '@/components/ui/page'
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
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ledger"
        subtitle="Parsed UPI narrations from 12 banks. Trap rows are the ones a keyword tagger gets wrong."
        aside={
          <span className="text-[15px] text-label-2 tabular-nums">
            {rows.length} of {mLedger.length}
          </span>
        }
      />
      <Filters />
      <Totals rows={rows} />
      <LedgerTable rows={rows} />
    </div>
  )
}
