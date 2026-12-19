import { useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { PageHeader } from '@/components/ui/page'
import { SpendCharts } from '@/components/charts'
import { Filters } from '@/components/filters'
import { LedgerTable } from '@/components/ledger'
import { Totals } from '@/components/totals'
import { UploadPanel } from '@/components/upload'

import { useFiltersStore } from '@/stores/filters'
import { useLedgerStore } from '@/stores/ledger'
import { filterLedger } from '@/lib/ledger'

export const Route = createFileRoute('/_layout/')({
  component: LedgerRoute,
})

function LedgerRoute() {
  const filters = useFiltersStore((state) => state.filters)
  const ledger = useLedgerStore((state) => state.rows)
  const rows = useMemo(() => filterLedger(ledger, filters), [ledger, filters])
  // the charts keep every month so a month filter doesn't shrink them to one bar
  const chartRows = useMemo(() => filterLedger(ledger, { ...filters, month: 'all' }), [ledger, filters])

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ledger"
        subtitle="Parsed UPI narrations from 12 banks. Trap rows are the ones a keyword tagger gets wrong."
        aside={
          <span className="text-[15px] text-label-2 tabular-nums">
            {rows.length} of {ledger.length}
          </span>
        }
      />
      <UploadPanel />
      <Filters />
      <SpendCharts rows={chartRows} />
      <Totals rows={rows} />
      <LedgerTable rows={rows} />
    </div>
  )
}
