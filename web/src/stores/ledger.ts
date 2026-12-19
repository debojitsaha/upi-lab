import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { type Source, type Transaction } from '@/schema/ledger'
import { mLedger } from '@/lib/data'

type LedgerStore = {
  rows: Transaction[]
  source: Source
  fileName: string | null
  skipped: string[]
  load: (rows: Transaction[], fileName: string, skipped: string[]) => void
  useSample: () => void
}

// uploaded rows live only in this tab's memory: nothing is stored or sent anywhere
export const useLedgerStore = create<LedgerStore>()(
  immer((set) => ({
    rows: mLedger,
    source: 'sample',
    fileName: null,
    skipped: [],
    load: (rows, fileName, skipped) =>
      set((state) => {
        state.rows = rows
        state.source = 'upload'
        state.fileName = fileName
        state.skipped = skipped
      }),
    useSample: () =>
      set((state) => {
        state.rows = mLedger
        state.source = 'sample'
        state.fileName = null
        state.skipped = []
      }),
  })),
)
