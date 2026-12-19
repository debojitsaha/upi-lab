import { type z } from 'zod'

import {
  type Category,
  type FilterState,
  type Question,
  type Transaction,
  QuestionSchema,
  TransactionSchema,
} from '@/schema/ledger'

const mInrFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const parseJsonl = <T extends z.ZodType>(raw: string, schema: T): z.infer<T>[] =>
  raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => {
      try {
        return schema.parse(JSON.parse(line))
      } catch (error) {
        throw new Error(`Invalid JSONL line ${index + 1}: ${String(error)}`)
      }
    })

export const parseLedger = (raw: string): Transaction[] => parseJsonl(raw, TransactionSchema)

export const parseQuestions = (raw: string): Question[] => parseJsonl(raw, QuestionSchema)

export const signedAmount = (transaction: Transaction) =>
  transaction.direction === 'debit' ? -transaction.amount : transaction.amount

export const formatInr = (amount: number) => mInrFormat.format(amount)

export const displayName = (transaction: Transaction) =>
  transaction.merchant ?? transaction.person ?? 'unknown'

export const labelOf = (value: string) => value.replaceAll('_', ' ')

export const filterLedger = (rows: Transaction[], filters: FilterState) => {
  const query = filters.search.trim().toLowerCase()
  return rows.filter((row) => {
    if (filters.month !== 'all' && !row.date.startsWith(filters.month)) return false
    if (filters.category !== 'all' && row.category !== filters.category) return false
    if (filters.bank !== 'all' && row.bank !== filters.bank) return false
    if (filters.direction !== 'all' && row.direction !== filters.direction) return false
    if (query.length === 0) return true
    return [row.narration, row.merchant, row.person].some((field) =>
      field === null ? false : field.toLowerCase().includes(query),
    )
  })
}

export const categoryTotals = (rows: Transaction[]) => {
  const totals = new Map<Category, number>()
  for (const row of rows) {
    if (row.direction !== 'debit') continue
    totals.set(row.category, (totals.get(row.category) ?? 0) + row.amount)
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((left, right) => right.total - left.total)
}

export const pickExamples = (questions: Question[], limit: number) => {
  const seen = new Set<string>()
  const picked = questions.filter((question) => {
    if (seen.has(question.kind)) return false
    seen.add(question.kind)
    return true
  })
  const rest = questions.filter((question) => !picked.includes(question))
  return [...picked, ...rest].slice(0, limit)
}

export const monthsOf = (rows: Transaction[]) => [...new Set(rows.map((row) => row.date.slice(0, 7)))].sort()

const mCompactInr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export const formatInrCompact = (amount: number) => mCompactInr.format(amount)

// debit spend per calendar month, oldest first
export const monthlySpend = (rows: Transaction[]) => {
  const totals = new Map<string, number>()
  for (const row of rows) {
    if (row.direction !== 'debit') continue
    const month = row.date.slice(0, 7)
    totals.set(month, (totals.get(month) ?? 0) + row.amount)
  }
  return [...totals.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([month, total]) => ({ month, total }))
}

// debit spend for each month of the year, one series per year, for the latest `limit` years
export const yearlySpend = (rows: Transaction[], limit = 3) => {
  const byYear = new Map<string, number[]>()
  for (const { month, total } of monthlySpend(rows)) {
    const year = month.slice(0, 4)
    const months = byYear.get(year) ?? Array.from({ length: 12 }, () => 0)
    months[Number(month.slice(5, 7)) - 1] = total
    byYear.set(year, months)
  }
  return [...byYear.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(-limit)
    .map(([year, months]) => ({ year, months, total: months.reduce((sum, value) => sum + value, 0) }))
}
