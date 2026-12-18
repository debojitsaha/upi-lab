import { useMemo, useState } from 'react'
import { DownloadSimpleIcon, WarningIcon } from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { Filters } from '@/components/filters'

import { useFiltersStore } from '@/stores/filters'
import { type Format, FormatSchema } from '@/schema/ledger'
import { mLedger } from '@/lib/data'
import { buildExport, downloadFile, exportFileName } from '@/lib/export'
import { filterLedger } from '@/lib/ledger'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_layout/export')({
  component: ExportRoute,
})

function ExportRoute() {
  const filters = useFiltersStore((state) => state.filters)
  const [format, setFormat] = useState<Format>('csv')
  const [error, setError] = useState<string | null>(null)
  const rows = useMemo(() => filterLedger(mLedger, filters), [filters])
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
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Export</h1>
      <Filters />
      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex w-fit rounded-lg border border-zinc-200 p-1">
            {FormatSchema.options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFormat(option)}
                className={cn(
                  'rounded-md px-3 py-1 text-sm font-medium uppercase',
                  option === format ? 'bg-emerald-600 text-white' : 'text-zinc-600 hover:bg-zinc-100',
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <p className="text-sm text-zinc-500">
            <span className="font-medium text-zinc-900 tabular-nums">{rows.length}</span> rows will be exported to{' '}
            <span className="font-mono text-zinc-900">{fileName}</span>
          </p>
        </div>
        <Button onClick={handleDownload} disabled={rows.length === 0}>
          <DownloadSimpleIcon className="size-4" />
          Download
        </Button>
      </div>
      {error === null ? null : (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <WarningIcon className="size-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  )
}
