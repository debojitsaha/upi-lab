import { describe, expect, it } from 'vitest'

import { mDefaultFilters } from '@/stores/filters'
import { type FilterState, type Transaction } from '@/schema/ledger'
import { mLedger, mQuestions } from '@/lib/data'
import {
  categoryTotals,
  monthlySpend,
  yearlySpend,
  displayName,
  filterLedger,
  formatInr,
  parseLedger,
  pickExamples,
  signedAmount,
} from '@/lib/ledger'

const mRow: Transaction = {
  id: 't000',
  date: '2026-09-01',
  amount: 500,
  direction: 'debit',
  bank: 'hdfc',
  narration: 'UPI/SWIGGY/1234',
  merchant: 'Swiggy',
  person: null,
  category: 'food_delivery',
  traps: [],
}

const mRows: Transaction[] = [
  mRow,
  { ...mRow, id: 't001', date: '2026-10-03', amount: 1200, category: 'groceries', bank: 'sbi', merchant: 'Blinkit', narration: 'UPI/BLINKIT/99' },
  { ...mRow, id: 't002', date: '2026-10-09', amount: 300, merchant: 'Zomato', narration: 'UPI/ZOMATO/77' },
  { ...mRow, id: 't003', date: '2026-11-01', amount: 90000, direction: 'credit', category: 'salary', merchant: 'Globex', narration: 'NEFT SALARY' },
  { ...mRow, id: 't004', date: '2026-11-05', amount: 2000, category: 'p2p_transfer', merchant: null, person: 'PRIYA S', narration: 'UPI/P2P/priya@okaxis' },
]

const withFilters = (overrides: Partial<FilterState>) => filterLedger(mRows, { ...mDefaultFilters, ...overrides })

describe('filterLedger', () => {
  it('returns everything with default filters', () => {
    expect(withFilters({})).toHaveLength(5)
  })

  it('filters by month', () => {
    expect(withFilters({ month: '2026-10' }).map((row) => row.id)).toEqual(['t001', 't002'])
  })

  it('filters by category, bank and direction', () => {
    expect(withFilters({ category: 'food_delivery' }).map((row) => row.id)).toEqual(['t000', 't002'])
    expect(withFilters({ bank: 'sbi' }).map((row) => row.id)).toEqual(['t001'])
    expect(withFilters({ direction: 'credit' }).map((row) => row.id)).toEqual(['t003'])
  })

  it('searches narration, merchant and person case-insensitively', () => {
    expect(withFilters({ search: 'zomato' }).map((row) => row.id)).toEqual(['t002'])
    expect(withFilters({ search: 'priya s' }).map((row) => row.id)).toEqual(['t004'])
    expect(withFilters({ search: 'okaxis' }).map((row) => row.id)).toEqual(['t004'])
    expect(withFilters({ search: '  ' })).toHaveLength(5)
  })

  it('combines filters', () => {
    expect(withFilters({ month: '2026-10', category: 'food_delivery', search: 'zom' }).map((row) => row.id)).toEqual(['t002'])
    expect(withFilters({ month: '2026-09', direction: 'credit' })).toHaveLength(0)
  })
})

describe('categoryTotals', () => {
  it('sums debits per category, sorted descending', () => {
    expect(categoryTotals(mRows)).toEqual([
      { category: 'p2p_transfer', total: 2000 },
      { category: 'groceries', total: 1200 },
      { category: 'food_delivery', total: 800 },
    ])
  })

  it('ignores credits and empty input', () => {
    expect(categoryTotals(mRows.filter((row) => row.direction === 'credit'))).toEqual([])
    expect(categoryTotals([])).toEqual([])
  })
})

describe('amounts and names', () => {
  it('signs debits negative and credits positive', () => {
    expect(signedAmount(mRow)).toBe(-500)
    expect(signedAmount({ ...mRow, direction: 'credit' })).toBe(500)
  })

  it('formats rupees with en-IN grouping', () => {
    expect(formatInr(110000)).toBe('₹1,10,000')
    expect(formatInr(-1025)).toBe('-₹1,025')
  })

  it('falls back from merchant to person to unknown', () => {
    expect(displayName(mRow)).toBe('Swiggy')
    expect(displayName({ ...mRow, merchant: null, person: 'RAHUL K' })).toBe('RAHUL K')
    expect(displayName({ ...mRow, merchant: null })).toBe('unknown')
  })
})

describe('data', () => {
  it('parses the full ledger and questions', () => {
    expect(mLedger).toHaveLength(293)
    expect(mQuestions).toHaveLength(51)
  })

  it('rejects a malformed line', () => {
    expect(() => parseLedger('{"id":"t1"}')).toThrow(/line 1/)
  })

  it('picks examples across question kinds', () => {
    const examples = pickExamples(mQuestions, 6)
    expect(examples).toHaveLength(6)
    expect(new Set(examples.map((example) => example.kind)).size).toBe(6)
  })
})

describe('monthlySpend and yearlySpend', () => {
  const row = (date: string, amount: number, direction: Transaction['direction'] = 'debit'): Transaction => ({
    ...mRow,
    id: date,
    date,
    amount,
    direction,
  })
  const rows = [row('2025-09-03', 100), row('2026-09-01', 300), row('2026-09-20', 200), row('2026-10-02', 50, 'credit')]

  it('sums debits per month, oldest first', () => {
    expect(monthlySpend(rows)).toEqual([
      { month: '2025-09', total: 100 },
      { month: '2026-09', total: 500 },
    ])
  })

  it('lines the same month up across years', () => {
    const years = yearlySpend(rows)
    expect(years.map((year) => [year.year, year.months[8], year.total])).toEqual([
      ['2025', 100, 100],
      ['2026', 500, 500],
    ])
  })
})
