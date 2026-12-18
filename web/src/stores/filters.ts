import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { type FilterState } from '@/schema/ledger'

type FiltersStore = {
  filters: FilterState
  setMonth: (month: FilterState['month']) => void
  setCategory: (category: FilterState['category']) => void
  setBank: (bank: FilterState['bank']) => void
  setDirection: (direction: FilterState['direction']) => void
  setSearch: (search: string) => void
  reset: () => void
}

export const mDefaultFilters: FilterState = {
  month: 'all',
  category: 'all',
  bank: 'all',
  direction: 'all',
  search: '',
}

export const useFiltersStore = create<FiltersStore>()(
  immer((set) => ({
    filters: { ...mDefaultFilters },
    setMonth: (month) =>
      set((state) => {
        state.filters.month = month
      }),
    setCategory: (category) =>
      set((state) => {
        state.filters.category = category
      }),
    setBank: (bank) =>
      set((state) => {
        state.filters.bank = bank
      }),
    setDirection: (direction) =>
      set((state) => {
        state.filters.direction = direction
      }),
    setSearch: (search) =>
      set((state) => {
        state.filters.search = search
      }),
    reset: () =>
      set((state) => {
        state.filters = { ...mDefaultFilters }
      }),
  })),
)
