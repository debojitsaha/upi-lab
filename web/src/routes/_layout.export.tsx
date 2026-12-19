import { useMemo, useState } from 'react'
import { DownloadSimpleIcon, WarningIcon } from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { ErrorNotice, PageHeader } from '@/components/ui/page'
import { Segmented } from '@/components/ui/segmented'
import { Filters } from '@/components/filters'

import { useFiltersStore } from '@/stores/filters'
import { useLedgerStore } from '@/stores/ledger'
import { type Format, FormatSchema } from '@/schema/ledger'
import { buildExport, downloadFile, exportFileName } from '@/lib/export'
import { filterLedger } from '@/lib/ledger'

export const Route = createFileRoute('/_layout/export')({
  component: ExportRoute,
})

const mFormatOptions = FormatSchema.options.map((option) => ({ value: option, label: option.toUpperCase() }))

function ExportRoute() {
  const filters = useFiltersStore((state) => state.filters)
  const [format, setFormat] = useState<Format>('csv')
  const [error, setError] = useState<string | null>(null)
  const ledger = useLedgerStore((state) => state.rows)
  const rows = useMemo(() => filterLedger(ledger, filters), [ledger, filters])
  const fileName = exportFileName(filters.month, format)

  const handleDownload = () => {
    try {
      downloadFile(buildExport(rows, format), fileName, format)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Export" subtitle="Download exactly what the filters show, ready for a spreadsheet." />
      <Filters />
      <div className="flex flex-col gap-4 rounded-2xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-2">
          <Segmented label="Format" value={format} options={mFormatOptions} onChange={setFormat} />
          <p className="text-[15px] text-label-2">
            <span className="font-semibold text-label tabular-nums">{rows.length}</span> rows will be exported to{' '}
            <span className="font-mono text-[13px] text-label">{fileName}</span>
          </p>
        </div>
        <Button onClick={handleDownload} disabled={rows.length === 0}>
          <DownloadSimpleIcon className="size-4" />
          Download
        </Button>
      </div>
      {error === null ? null : <ErrorNotice icon={<WarningIcon weight="fill" className="size-4" />}>{error}</ErrorNotice>}
    </div>
  )
}
