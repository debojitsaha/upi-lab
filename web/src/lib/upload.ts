import {
  type Bank,
  type Direction,
  type InputRow,
  type Transaction,
  BankSchema,
  InputRowSchema,
  TransactionSchema,
} from '@/schema/ledger'
import { parseCsv } from '@/lib/csv'
import { parseNarration } from '@/lib/parse'
import { tagTxn } from '@/lib/tag'

export type UploadResult = {
  rows: Transaction[]
  skipped: number
  reasons: string[]
}

export const mMaxUploadBytes = 10 * 1024 * 1024
const mMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const mDebitWords = new Set(['dr', 'debit', 'd', 'withdrawal', 'out'])
const mCreditWords = new Set(['cr', 'credit', 'c', 'deposit', 'in'])

const mColumns = {
  date: ['date', 'txn date', 'transaction date', 'value date', 'tran date', 'posting date'],
  narration: ['narration', 'description', 'remarks', 'particulars', 'transaction remarks', 'details'],
  amount: ['amount', 'amount inr', 'txn amount', 'transaction amount'],
  debit: ['debit', 'withdrawal', 'withdrawal amt', 'withdrawal amount', 'debit amount', 'dr'],
  credit: ['credit', 'deposit', 'deposit amt', 'deposit amount', 'credit amount', 'cr'],
  direction: ['direction', 'type', 'dr/cr', 'cr/dr', 'transaction type'],
  bank: ['bank'],
} as const

type Column = keyof typeof mColumns

const clean = (header: string) => header.toLowerCase().replace(/[.()₹]/g, ' ').replace(/\s+/g, ' ').trim()

const pad = (value: number) => String(value).padStart(2, '0')

export const normalizeDate = (raw: string): string | null => {
  const text = raw.trim().toLowerCase()
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
  const dmy = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})\b/)
  const named = text.match(/^(\d{1,2})[\s/-]([a-z]{3})[a-z]*[\s/-](\d{2}|\d{4})\b/)
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : dmy
      ? [Number(dmy[3]), Number(dmy[2]), Number(dmy[1])]
      : named
        ? [Number(named[3]), mMonths.indexOf(named[2] ?? '') + 1, Number(named[1])]
        : null
  if (parts === null) return null
  const [rawYear = 0, month = 0, day = 0] = parts
  const year = rawYear < 100 ? 2000 + rawYear : rawYear
  const date = new Date(Date.UTC(year, month - 1, day))
  if (month < 1 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${pad(month)}-${pad(day)}`
}

export const parseAmount = (raw: string | number | undefined): number | null => {
  if (raw === undefined) return null
  if (typeof raw === 'number') return Number.isFinite(raw) && raw !== 0 ? raw : null
  const text = raw.replace(/[₹,\s]|inr|rs\.?/gi, '')
  if (text.length === 0) return null
  const value = Number(text.replace(/^\((.*)\)$/, '-$1'))
  return Number.isFinite(value) && value !== 0 ? value : null
}

const directionOf = (raw: string | undefined): Direction | undefined => {
  const word = raw?.trim().toLowerCase() ?? ''
  return mDebitWords.has(word) ? 'debit' : mCreditWords.has(word) ? 'credit' : undefined
}

const toTransaction = (input: InputRow, index: number, bank: Bank | undefined): Transaction | string => {
  const date = normalizeDate(input.date)
  if (date === null) return `unreadable date "${input.date}"`
  const amount = parseAmount(input.amount)
  if (amount === null) return 'no amount'
  const hinted = directionOf(input.direction) ?? (amount < 0 ? 'debit' : undefined)
  const bankHint = BankSchema.safeParse(input.bank?.trim().toLowerCase()).data ?? bank
  let txn
  try {
    txn = parseNarration(input.narration, bankHint, hinted)
  } catch {
    return 'not a UPI narration this parser knows'
  }
  const rowBank = txn.bank ?? bankHint
  if (rowBank === undefined) return 'bank unclear; pick the bank before uploading'
  return {
    id: `u${String(index + 1).padStart(5, '0')}`,
    date,
    amount: Math.abs(amount),
    direction: hinted ?? txn.direction,
    bank: rowBank,
    narration: input.narration.trim(),
    ...tagTxn(txn),
    traps: [],
  }
}

const fromCsv = (text: string): InputRow[] => {
  const table = parseCsv(text)
  const headerIndex = table.findIndex((cells) => {
    const names = cells.map(clean)
    return mColumns.date.some((name) => names.includes(name)) && mColumns.narration.some((name) => names.includes(name))
  })
  const header = table[headerIndex]
  if (header === undefined) throw new Error('No header row with a date and a narration (or description) column.')
  const names = header.map(clean)
  const find = (column: Column) => names.findIndex((name) => (mColumns[column] as readonly string[]).includes(name))
  const at = Object.fromEntries((Object.keys(mColumns) as Column[]).map((column) => [column, find(column)])) as Record<
    Column,
    number
  >
  const cell = (cells: string[], column: Column) => (at[column] < 0 ? undefined : cells[at[column]]?.trim())
  return table.slice(headerIndex + 1).map((cells) => {
    const debit = parseAmount(cell(cells, 'debit'))
    const credit = parseAmount(cell(cells, 'credit'))
    const split = debit !== null ? { amount: -Math.abs(debit), direction: 'debit' } : credit !== null ? { amount: Math.abs(credit), direction: 'credit' } : null
    return {
      date: cell(cells, 'date') ?? '',
      narration: cell(cells, 'narration') ?? '',
      amount: split?.amount ?? cell(cells, 'amount') ?? '',
      direction: split?.direction ?? cell(cells, 'direction'),
      bank: cell(cells, 'bank'),
    }
  })
}

const fromJson = (text: string): unknown[] => {
  const trimmed = text.trim()
  if (trimmed.startsWith('[')) {
    const parsed: unknown = JSON.parse(trimmed)
    if (!Array.isArray(parsed)) throw new Error('Expected a JSON array of transactions.')
    return parsed
  }
  return trimmed
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as unknown)
}

export const buildUpload = (fileName: string, text: string, bank?: Bank): UploadResult => {
  const isJson = /\.jsonl?$/i.test(fileName) || /^\s*[[{]/.test(text)
  const items = isJson ? fromJson(text) : fromCsv(text)
  const rows: Transaction[] = []
  const reasons = new Map<string, number>()
  items.forEach((item, index) => {
    const ready = TransactionSchema.safeParse(item)
    if (ready.success) {
      rows.push(ready.data)
      return
    }
    const input = InputRowSchema.safeParse(item)
    const result = input.success ? toTransaction(input.data, index, bank) : 'missing date, narration or amount'
    if (typeof result === 'string') reasons.set(result, (reasons.get(result) ?? 0) + 1)
    else rows.push(result)
  })
  if (rows.length === 0 && items.length > 0) {
    throw new Error(`None of the ${items.length} rows could be read. Most common reason: ${[...reasons.keys()][0] ?? 'unknown'}.`)
  }
  rows.sort((left, right) => left.date.localeCompare(right.date))
  return {
    rows,
    skipped: [...reasons.values()].reduce((sum, count) => sum + count, 0),
    reasons: [...reasons.entries()].sort((left, right) => right[1] - left[1]).map(([reason, count]) => `${count} × ${reason}`),
  }
}
