import { type ChangeEvent, useState } from 'react'
import { ArrowCounterClockwiseIcon, FileArrowUpIcon, LockKeyIcon, WarningIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { ErrorNotice } from '@/components/ui/page'
import { Select } from '@/components/ui/select'

import { useFiltersStore } from '@/stores/filters'
import { useLedgerStore } from '@/stores/ledger'
import { type Bank, BankSchema } from '@/schema/ledger'
import { buildUpload, mMaxUploadBytes } from '@/lib/upload'
import { mPrivacyUrl } from '@/constants/links'

export const UploadPanel = () => {
  const source = useLedgerStore((state) => state.source)
  const fileName = useLedgerStore((state) => state.fileName)
  const count = useLedgerStore((state) => state.rows.length)
  const skipped = useLedgerStore((state) => state.skipped)
  const load = useLedgerStore((state) => state.load)
  const useSample = useLedgerStore((state) => state.useSample)
  const resetFilters = useFiltersStore((state) => state.reset)
  const [bank, setBank] = useState<Bank | 'auto'>('auto')
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    if (file.size > mMaxUploadBytes) {
      setError('That file is over 10 MB. Export a shorter date range and try again.')
      return
    }
    try {
      const result = buildUpload(file.name, await file.text(), bank === 'auto' ? undefined : bank)
      load(result.rows, file.name, result.reasons)
      resetFilters()
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  const handleSample = () => {
    useSample()
    resetFilters()
    setError(null)
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[17px] font-semibold">
            {source === 'sample' ? 'Sample data' : fileName}
          </h2>
          <p className="text-[13px] text-label-2">
            {source === 'sample'
              ? `${count} synthetic transactions. Upload your own CSV or JSON statement to explore it here.`
              : `${count} UPI transactions read${skipped.length > 0 ? `, some rows skipped (${skipped.join(', ')})` : ''}. Categories come from keyword rules and may be wrong.`}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Select
            label="Bank"
            className="h-9"
            value={bank}
            onChange={(event) => setBank(event.target.value === 'auto' ? 'auto' : BankSchema.parse(event.target.value))}
          >
            <option value="auto">Detect</option>
            {BankSchema.options.map((option) => (
              <option key={option} value={option}>
                {option.toUpperCase()}
              </option>
            ))}
          </Select>
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-label px-3.5 text-[14px] font-medium text-canvas transition-opacity hover:opacity-85 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
            <FileArrowUpIcon weight="fill" className="size-4.5" />
            Upload
            <input type="file" accept=".csv,.json,.jsonl,text/csv,application/json" onChange={handleFile} className="sr-only" />
          </label>
          {source === 'upload' ? (
            <Button variant="outline" className="h-9 gap-1.5 px-3.5 text-[14px]" onClick={handleSample}>
              <ArrowCounterClockwiseIcon className="size-4.5" />
              Sample data
            </Button>
          ) : null}
        </div>
      </div>
      <p className="flex gap-2 text-[13px] text-label-2">
        <LockKeyIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-positive" />
        <span>
          Your file is read and parsed in this browser tab. It is never uploaded, stored or sent anywhere, and closing
          the tab forgets it.{' '}
          <a href={mPrivacyUrl} target="_blank" rel="noreferrer" className="font-medium text-label underline decoration-separator underline-offset-2 hover:decoration-label">
            How to check this yourself
          </a>
        </span>
      </p>
      {error === null ? null : <ErrorNotice icon={<WarningIcon weight="fill" className="size-4" />}>{error}</ErrorNotice>}
    </section>
  )
}
