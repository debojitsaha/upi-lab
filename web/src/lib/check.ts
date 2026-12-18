import { type Cell } from '@/schema/ask'

const mNumberPattern = /\d+(?:,\d+)*(?:\.\d+)?/g

export const mTolerance = 1

export const numbers = (text: string) =>
  [...text.matchAll(mNumberPattern)].map((match) => Number(match[0].replaceAll(',', '')))

export const ungrounded = (answer: string, question: string, rows: Cell[][]) => {
  const asked = numbers(question)
  // signs are dropped on both sides, so "₹3,000 less" is grounded by a -3000 difference
  const cells = rows.flat().flatMap((cell) => (typeof cell === 'number' ? [Math.abs(cell)] : []))
  return numbers(answer).filter(
    (number) => !asked.includes(number) && !cells.some((cell) => Math.abs(number - cell) <= mTolerance),
  )
}

export const sameValue = (value: Cell, other: Cell) => {
  if (typeof value === 'string' || typeof other === 'string') {
    return (
      typeof value === 'string' &&
      typeof other === 'string' &&
      value.trim().toLowerCase() === other.trim().toLowerCase()
    )
  }
  return value !== null && other !== null && Math.abs(value - other) <= mTolerance
}

export const repr = (cell: Cell) => {
  if (cell === null) return 'None'
  if (typeof cell === 'number') return String(cell)
  const quote = cell.includes("'") && !cell.includes('"') ? '"' : "'"
  const body = cell
    .replaceAll('\\', '\\\\')
    .replaceAll(quote, `\\${quote}`)
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\t', '\\t')
  return `${quote}${body}${quote}`
}
