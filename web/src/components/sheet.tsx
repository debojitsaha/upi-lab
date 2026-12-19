import { type ReactNode, useEffect, useRef, useState } from 'react'
import { WarningIcon, XIcon } from '@phosphor-icons/react'

import { Avatar } from '@/components/avatar'

import { type Transaction } from '@/schema/ledger'
import { displayName, formatInr, labelOf } from '@/lib/ledger'
import { parseNarration } from '@/lib/parse'

type DetailSheetProps = {
  row: Transaction | null
  onClose: () => void
}

const mDateFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const parsed = (row: Transaction) => {
  try {
    return parseNarration(row.narration, row.bank)
  } catch {
    return null
  }
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 px-4 py-3">
    <dt className="shrink-0 text-[15px] text-label-2">{label}</dt>
    <dd className="min-w-0 text-right text-[15px] break-all text-label">{children}</dd>
  </div>
)

// a native dialog gives focus trapping, Escape and the backdrop for free
export const DetailSheet = ({ row, onClose }: DetailSheetProps) => {
  const dialog$ = useRef<HTMLDialogElement>(null)
  // keep the last row on screen while the sheet slides out
  const [shown, setShown] = useState<Transaction | null>(row)
  if (row !== null && row !== shown) setShown(row)

  useEffect(() => {
    const dialog = dialog$.current
    if (dialog === null) return
    if (row !== null && !dialog.open) dialog.showModal()
    if (row === null && dialog.open) dialog.close()
  }, [row])

  const txn = shown === null ? null : parsed(shown)

  return (
    <dialog
      ref={dialog$}
      onClose={onClose}
      onClick={(event) => (event.target === dialog$.current ? onClose() : undefined)}
      aria-label="Transaction details"
      className="sheet mx-0 mt-auto mb-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl border-t border-separator bg-sheet p-0 text-label sm:border-t-0 sm:border-l sm:mt-0 sm:mr-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:max-w-md sm:rounded-none sm:rounded-l-3xl"
    >
      {shown === null ? null : (
        <div className="flex flex-col gap-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <span className="mx-auto -mt-2 h-1.5 w-10 rounded-full bg-fill-strong sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar row={shown} size="lg" />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[17px] font-semibold">{displayName(shown)}</span>
                <span className="text-[13px] text-label-2">{mDateFormat.format(new Date(`${shown.date}T00:00:00`))}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-fill text-label-2 hover:text-label focus-visible:outline-2 focus-visible:outline-ring"
            >
              <XIcon weight="bold" className="size-4" aria-label="Close" />
            </button>
          </div>
          <p className={shown.direction === 'credit' ? 'text-[34px] font-semibold tabular-nums text-positive' : 'text-[34px] font-semibold tabular-nums'}>
            {shown.direction === 'credit' ? '+' : shown.direction === 'debit' ? '−' : ''}
            {formatInr(shown.amount)}
          </p>
          {shown.traps.length > 0 ? (
            <div className="flex items-start gap-2 rounded-2xl bg-caution-soft px-4 py-3 text-[13px] text-caution">
              <WarningIcon weight="fill" className="mt-0.5 size-4 shrink-0" />
              <span>
                Trap row: {shown.traps.map(labelOf).join(', ')}. A keyword tagger tends to get this one wrong.
              </span>
            </div>
          ) : null}
          <section className="flex flex-col gap-1.5">
            <h3 className="px-4 text-[13px] text-label-2 uppercase">Details</h3>
            <dl className="divide-y divide-separator rounded-2xl bg-sheet-group">
              <Field label="Category">
                <span className="capitalize">{labelOf(shown.category)}</span>
              </Field>
              <Field label="Bank">{shown.bank.toUpperCase()}</Field>
              <Field label="Direction">
                <span className="capitalize">{shown.direction}</span>
              </Field>
            </dl>
          </section>
          <section className="flex flex-col gap-1.5">
            <h3 className="px-4 text-[13px] text-label-2 uppercase">Parsed from the narration</h3>
            {txn === null ? (
              <p className="rounded-2xl bg-sheet-group px-4 py-3 text-[15px] text-label-2">The parser couldn't read this narration.</p>
            ) : (
              <dl className="divide-y divide-separator rounded-2xl bg-sheet-group">
                <Field label="VPA">{txn.vpa === null ? '—' : <span className="font-mono text-[13px]">{txn.vpa}</span>}</Field>
                <Field label="RRN">
                  <span className="font-mono text-[13px]">{txn.rrn}</span>
                </Field>
                <Field label="Bank code">{txn.bank_code ?? '—'}</Field>
                <Field label="PSP">{txn.psp ?? '—'}</Field>
                <Field label="Note">{txn.note ?? '—'}</Field>
              </dl>
            )}
          </section>
          <section className="flex flex-col gap-1.5">
            <h3 className="px-4 text-[13px] text-label-2 uppercase">Raw narration</h3>
            <p className="rounded-2xl bg-sheet-group px-4 py-3 font-mono text-[12px] break-all text-label-2">{shown.narration}</p>
          </section>
        </div>
      )}
    </dialog>
  )
}
