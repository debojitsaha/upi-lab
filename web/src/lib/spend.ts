import { type Transaction } from '@/schema/ledger'
import { monthName } from '@/lib/ledger'

export type Series = { key: string; label: string; values: (number | null)[] }

const daysIn = (month: string) => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()

export const previousMonth = (month: string) => {
  const date = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const debits = (rows: Transaction[]) => rows.filter((row) => row.direction === 'debit')

// running debit total for each day of the month; days after the last transaction stay null when it's the newest month
export const cumulativeByDay = (rows: Transaction[], month: string, openEnded = false): (number | null)[] => {
  const daily = Array.from({ length: daysIn(month) }, () => 0)
  let lastDay = 0
  for (const row of debits(rows)) {
    if (!row.date.startsWith(month)) continue
    const day = Number(row.date.slice(8, 10))
    daily[day - 1] = (daily[day - 1] ?? 0) + row.amount
    lastDay = Math.max(lastDay, day)
  }
  let running = 0
  return daily.map((value, index) => {
    running += value
    return openEnded && index + 1 > lastDay ? null : running
  })
}

// debit total for each month of the year; months outside the span the data covers stay null
export const monthlyInYear = (rows: Transaction[], year: string): (number | null)[] => {
  const totals = Array.from({ length: 12 }, () => 0)
  let firstMonth = 13
  let lastMonth = 0
  for (const row of rows) {
    if (!row.date.startsWith(year)) continue
    const month = Number(row.date.slice(5, 7))
    firstMonth = Math.min(firstMonth, month)
    lastMonth = Math.max(lastMonth, month)
    if (row.direction === 'debit') totals[month - 1] = (totals[month - 1] ?? 0) + row.amount
  }
  return totals.map((value, index) => (index + 1 < firstMonth || index + 1 > lastMonth ? null : value))
}

export const hasMonth = (rows: Transaction[], month: string) => rows.some((row) => row.date.startsWith(month))

export const lastValue = (values: (number | null)[]) => values.filter((value) => value !== null).at(-1) ?? 0

export const monthTitle = (month: string) => `${monthName(Number(month.slice(5, 7)) - 1)} ${month.slice(0, 4)}`
