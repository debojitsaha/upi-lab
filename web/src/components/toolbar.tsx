import { type ReactNode, useMemo, useState } from 'react'
import {
  DownloadSimpleIcon,
  MagnifyingGlassIcon,
  XIcon,
} from '@phosphor-icons/react'

import { MenuItem, Popover } from '@/components/ui/popover'

import { useFiltersStore } from '@/stores/filters'
import { useLedgerStore } from '@/stores/ledger'
import {
  type FilterState,
  type Format,
  type Transaction,
  BankSchema,
  CategorySchema,
  DirectionSchema,
  FiltersSchema,
  FormatSchema,
} from '@/schema/ledger'
import { buildExport, downloadFile, exportFileName } from '@/lib/export'
import { filterLedger, labelOf, monthLabel, monthsOf } from '@/lib/ledger'

type Facet = 'month' | 'category' | 'bank' | 'direction'

type ToolbarProps = {
  rows: Transaction[]
}

const mFacetNames: Record<Facet, string> = {
  month: 'Month',
  category: 'Category',
  bank: 'Bank',
  direction: 'Direction',
}

const valueLabel = (facet: Facet, value: string) =>
  facet === 'month' ? monthLabel(value) : facet === 'bank' ? value.toUpperCase() : labelOf(value)

// how many rows each option would leave, given every other active filter
const facetCounts = (ledger: Transaction[], filters: FilterState, facet: Facet) => {
  const counts = new Map<string, number>()
  for (const row of filterLedger(ledger, { ...filters, [facet]: 'all' })) {
    const key = facet === 'month' ? row.date.slice(0, 7) : row[facet]
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

type FacetPillProps = {
  facet: Facet
  options: readonly string[]
  value: string
  counts: Map<string, number>
  onChange: (value: string) => void
}

const FacetPill = ({ facet, options, value, counts, onChange }: FacetPillProps) => (
  <Popover
    active={value !== 'all'}
    label={value === 'all' ? mFacetNames[facet] : <span className="capitalize">{valueLabel(facet, value)}</span>}
  >
    {(close) => (
      <div role="menu" aria-label={mFacetNames[facet]}>
        <MenuItem selected={value === 'all'} onSelect={() => {
          onChange('all')
          close()
        }}>
          All
        </MenuItem>
        {options.map((option) => (
          <MenuItem
            key={option}
            selected={value === option}
            hint={counts.get(option) ?? 0}
            onSelect={() => {
              onChange(option)
              close()
            }}
          >
            {valueLabel(facet, option)}
          </MenuItem>
        ))}
      </div>
    )}
  </Popover>
)

const Chip = ({ children, onRemove }: { children: ReactNode; onRemove: () => void }) => (
  <button
    type="button"
    onClick={onRemove}
    className="inline-flex h-7 items-center gap-1 rounded-full bg-fill pr-2 pl-3 text-[13px] text-label capitalize transition-colors hover:bg-fill-strong focus-visible:outline-2 focus-visible:outline-ring"
  >
    {children}
    <XIcon weight="bold" className="size-3 text-label-2" aria-label="Remove filter" />
  </button>
)

export const Toolbar = ({ rows }: ToolbarProps) => {
  const filters = useFiltersStore((state) => state.filters)
  const setMonth = useFiltersStore((state) => state.setMonth)
  const setCategory = useFiltersStore((state) => state.setCategory)
  const setBank = useFiltersStore((state) => state.setBank)
  const setDirection = useFiltersStore((state) => state.setDirection)
  const setSearch = useFiltersStore((state) => state.setSearch)
  const reset = useFiltersStore((state) => state.reset)
  const ledger = useLedgerStore((state) => state.rows)
  const [error, setError] = useState<string | null>(null)

  const months = useMemo(() => monthsOf(ledger).toReversed(), [ledger])
  const banks = useMemo(() => BankSchema.options.filter((bank) => ledger.some((row) => row.bank === bank)), [ledger])
  const categories = useMemo(
    () => CategorySchema.options.filter((category) => ledger.some((row) => row.category === category)),
    [ledger],
  )
  const counts = useMemo(
    () => ({
      month: facetCounts(ledger, filters, 'month'),
      category: facetCounts(ledger, filters, 'category'),
      bank: facetCounts(ledger, filters, 'bank'),
      direction: facetCounts(ledger, filters, 'direction'),
    }),
    [ledger, filters],
  )

  const setters: Record<Facet, (value: string) => void> = {
    month: (value) => setMonth(FiltersSchema.shape.month.parse(value)),
    category: (value) => setCategory(FiltersSchema.shape.category.parse(value)),
    bank: (value) => setBank(FiltersSchema.shape.bank.parse(value)),
    direction: (value) => setDirection(FiltersSchema.shape.direction.parse(value)),
  }
  const active = (Object.keys(mFacetNames) as Facet[]).filter((facet) => filters[facet] !== 'all')
  const isFiltered = active.length > 0 || filters.search.trim().length > 0

  const handleExport = (format: Format) => {
    try {
      downloadFile(buildExport(rows, format), exportFileName(filters.month, format), format)
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  return (
    <section aria-label="Filter and export" className="flex flex-col gap-3 rounded-2xl bg-surface p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search narrations, merchants and people</span>
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-label-3" />
          <input
            type="search"
            value={filters.search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search merchant, person or narration"
            className="h-9 w-full rounded-full bg-fill pr-3 pl-9 text-[15px] text-label placeholder:text-label-3 focus-visible:outline-2 focus-visible:outline-ring"
          />
        </label>
        <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:overflow-visible">
          <FacetPill facet="month" options={months} value={filters.month} counts={counts.month} onChange={setters.month} />
          <FacetPill
            facet="category"
            options={categories}
            value={filters.category}
            counts={counts.category}
            onChange={setters.category}
          />
          <FacetPill facet="bank" options={banks} value={filters.bank} counts={counts.bank} onChange={setters.bank} />
          <FacetPill
            facet="direction"
            options={DirectionSchema.options}
            value={filters.direction}
            counts={counts.direction}
            onChange={setters.direction}
          />
          <span className="mx-1 h-5 w-px shrink-0 bg-separator" aria-hidden="true" />
          <Popover
            align="end"
            label={
              <span className="inline-flex items-center gap-1.5">
                <DownloadSimpleIcon weight="bold" className="size-4.5" />
                Export
              </span>
            }
          >
            {(close) => (
              <div role="menu" aria-label="Export format" className="flex flex-col">
                <p className="px-3 pt-1.5 pb-1 text-[12px] text-label-3">
                  {rows.length} {rows.length === 1 ? 'row' : 'rows'} in view
                </p>
                {FormatSchema.options.map((format) => (
                  <MenuItem key={format} hint={`.${format}`} onSelect={() => {
                      handleExport(format)
                      close()
                    }}>
                    <span className="uppercase">{format}</span>
                  </MenuItem>
                ))}
              </div>
            )}
          </Popover>
        </div>
      </div>
      {isFiltered ? (
        <div className="flex flex-wrap items-center gap-2">
          {active.map((facet) => (
            <Chip key={facet} onRemove={() => setters[facet]('all')}>
              {mFacetNames[facet]}: {valueLabel(facet, filters[facet])}
            </Chip>
          ))}
          {filters.search.trim().length > 0 ? <Chip onRemove={() => setSearch('')}>“{filters.search.trim()}”</Chip> : null}
          <button
            type="button"
            onClick={reset}
            className="h-7 rounded-full px-2 text-[13px] font-medium text-label-2 hover:text-label focus-visible:outline-2 focus-visible:outline-ring"
          >
            Clear all
          </button>
        </div>
      ) : null}
      {error === null ? null : <p className="text-[13px] text-negative">{error}</p>}
    </section>
  )
}
