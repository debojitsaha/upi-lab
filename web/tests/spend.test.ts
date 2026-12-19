import { describe, expect, it } from 'vitest'

import { type Transaction } from '@/schema/ledger'
import { categorySlices } from '@/lib/category'
import { cumulativeByDay, lastValue, monthlyInYear, previousMonth } from '@/lib/spend'

const row = (date: string, amount: number, direction: Transaction['direction'] = 'debit'): Transaction => ({
  id: `${date}-${amount}`,
  date,
  amount,
  direction,
  bank: 'hdfc',
  narration: 'UPI/123456789012/x',
  merchant: 'x',
  person: null,
  category: 'groceries',
  traps: [],
})

describe('spend series', () => {
  const rows = [row('2026-11-02', 100), row('2026-11-02', 50), row('2026-11-10', 25), row('2026-11-12', 999, 'credit')]

  it('runs a debit total through every day of the month', () => {
    const values = cumulativeByDay(rows, '2026-11')
    expect(values).toHaveLength(30)
    expect(values[0]).toBe(0)
    expect(values[1]).toBe(150)
    expect(values[9]).toBe(175)
    expect(values[29]).toBe(175)
  })

  it('stops the newest month at its last transaction', () => {
    const values = cumulativeByDay(rows, '2026-11', true)
    expect(values[9]).toBe(175)
    expect(values[10]).toBeNull()
    expect(lastValue(values)).toBe(175)
  })

  it('sums each month of the year and leaves months outside the data empty', () => {
    const values = monthlyInYear([...rows, row('2026-09-01', 10)], '2026')
    expect(values[7]).toBeNull()
    expect(values[8]).toBe(10)
    expect(values[9]).toBe(0)
    expect(values[10]).toBe(175)
    expect(values[11]).toBeNull()
  })

  it('steps back across a year boundary', () => {
    expect(previousMonth('2026-01')).toBe('2025-12')
    expect(previousMonth('2026-11')).toBe('2026-10')
  })
})

describe('category slices', () => {
  it('keeps slotted categories and folds the rest into other', () => {
    const slices = categorySlices([
      { category: 'rent', total: 500 },
      { category: 'fuel', total: 40 },
      { category: 'health', total: 10 },
      { category: 'groceries', total: 30 },
    ])
    expect(slices.map((slice) => slice.key)).toEqual(['rent', 'groceries', 'other'])
    expect(slices.at(-1)?.total).toBe(50)
    expect(slices[0]?.color).toBe('var(--cat-1)')
  })
})
