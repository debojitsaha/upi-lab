import { type Format, type Month, type Transaction } from '@/schema/ledger'
import { signedAmount } from '@/lib/ledger'

const mBom = '\uFEFF'
const mCsvColumns = ['date', 'amount', 'direction', 'bank', 'merchant', 'person', 'category', 'narration']
const mMimeTypes: Record<Format, string> = {
  csv: 'text/csv;charset=utf-8',
  json: 'application/json;charset=utf-8',
}

export const escapeCsv = (value: string | number | null) => {
  if (value === null) return ''
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const toCsvRow = (row: Transaction) =>
  [
    row.date,
    signedAmount(row),
    row.direction,
    row.bank,
    row.merchant,
    row.person,
    row.category,
    row.narration,
  ]
    .map(escapeCsv)
    .join(',')

export const toCsv = (rows: Transaction[]) =>
  mBom + [mCsvColumns.join(','), ...rows.map(toCsvRow)].join('\r\n') + '\r\n'

export const toJson = (rows: Transaction[]) => JSON.stringify(rows, null, 2)

export const exportFileName = (month: Month, format: Format) => `upi-lab-${month}.${format}`

export const buildExport = (rows: Transaction[], format: Format) =>
  format === 'csv' ? toCsv(rows) : toJson(rows)

export const downloadFile = (content: string, fileName: string, format: Format) => {
  const blob = new Blob([content], { type: mMimeTypes[format] })
  const url = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}
