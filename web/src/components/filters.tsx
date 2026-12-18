import { ArrowCounterClockwiseIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'

import { useFiltersStore } from '@/stores/filters'
import {
  BankSchema,
  CategorySchema,
  DirectionSchema,
  FiltersSchema,
  MonthSchema,
} from '@/schema/ledger'
import { labelOf } from '@/lib/ledger'

export const Filters = () => {
  const filters = useFiltersStore((state) => state.filters)
  const setMonth = useFiltersStore((state) => state.setMonth)
  const setCategory = useFiltersStore((state) => state.setCategory)
  const setBank = useFiltersStore((state) => state.setBank)
  const setDirection = useFiltersStore((state) => state.setDirection)
  const setSearch = useFiltersStore((state) => state.setSearch)
  const reset = useFiltersStore((state) => state.reset)

  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
      <Select
        label="Month"
        value={filters.month}
        onChange={(event) => setMonth(FiltersSchema.shape.month.parse(event.target.value))}
      >
        {MonthSchema.options.map((month) => (
          <option key={month} value={month}>
            {month}
          </option>
        ))}
      </Select>
      <Select
        label="Category"
        value={filters.category}
        onChange={(event) => setCategory(FiltersSchema.shape.category.parse(event.target.value))}
      >
        <option value="all">all</option>
        {CategorySchema.options.map((category) => (
          <option key={category} value={category}>
            {labelOf(category)}
          </option>
        ))}
      </Select>
      <Select
        label="Bank"
        value={filters.bank}
        onChange={(event) => setBank(FiltersSchema.shape.bank.parse(event.target.value))}
      >
        <option value="all">all</option>
        {BankSchema.options.map((bank) => (
          <option key={bank} value={bank}>
            {bank.toUpperCase()}
          </option>
        ))}
      </Select>
      <Select
        label="Direction"
        value={filters.direction}
        onChange={(event) => setDirection(FiltersSchema.shape.direction.parse(event.target.value))}
      >
        <option value="all">all</option>
        {DirectionSchema.options.map((direction) => (
          <option key={direction} value={direction}>
            {direction}
          </option>
        ))}
      </Select>
      <div className="relative col-span-2 sm:col-span-1">
        <Input
          label="Search"
          type="search"
          placeholder="Narration, merchant, person"
          value={filters.search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full pl-8"
        />
        <MagnifyingGlassIcon className="pointer-events-none absolute bottom-2.5 left-2.5 size-4 text-zinc-400" />
      </div>
      <div className="flex items-end">
        <Button variant="outline" className="h-9 w-full" onClick={reset}>
          <ArrowCounterClockwiseIcon className="size-4" />
          Reset
        </Button>
      </div>
    </div>
  )
}
