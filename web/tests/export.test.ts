import { describe, expect, it } from 'vitest'

import { type Transaction } from '@/schema/ledger'
import { escapeCsv, exportFileName, toCsv, toJson } from '@/lib/export'

const mRows: Transaction[] = [
  {
    id: 't001',
    date: '2026-09-01',
    amount: 110000,
    direction: 'credit',
    bank: 'hdfc',
    narration: 'UPI-GLOBEX SOFTWARE PVT LTD-SALARY',
    merchant: 'Globex Software',
    person: null,
    category: 'salary',
    traps: [],
  },
  {
    id: 't002',
    date: '2026-09-02',
    amount: 1025,
    direction: 'debit',
    bank: 'kotak',
    narration: 'UPI/BLINKIT, "express"/NA',
    merchant: null,
    person: 'RAHUL K',
    category: 'groceries',
    traps: ['truncated_name'],
  },
]

describe('escapeCsv', () => {
  it('leaves plain values alone', () => {
    expect(escapeCsv('Blinkit')).toBe('Blinkit')
    expect(escapeCsv(-1025)).toBe('-1025')
  })

  it('writes null as an empty field', () => {
    expect(escapeCsv(null)).toBe('')
  })

  it('quotes fields with commas, quotes or newlines', () => {
    expect(escapeCsv('a,b')).toBe('"a,b"')
    expect(escapeCsv('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCsv('line\nbreak')).toBe('"line\nbreak"')
    expect(escapeCsv('carriage\rreturn')).toBe('"carriage\rreturn"')
  })
})

describe('toCsv', () => {
  const csv = toCsv(mRows)
  const lines = csv.slice(1).trimEnd().split('\r\n')

  it('starts with a UTF-8 BOM', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(new TextEncoder().encode(csv).slice(0, 3)).toEqual(new Uint8Array([0xef, 0xbb, 0xbf]))
  })

  it('writes the header in order', () => {
    expect(lines[0]).toBe('date,amount,direction,bank,merchant,person,category,narration')
  })

  it('signs amounts by direction', () => {
    expect(lines[1]).toBe('2026-09-01,110000,credit,hdfc,Globex Software,,salary,UPI-GLOBEX SOFTWARE PVT LTD-SALARY')
    expect(lines[2]).toBe('2026-09-02,-1025,debit,kotak,,RAHUL K,groceries,"UPI/BLINKIT, ""express""/NA"')
  })

  it('writes only the header for no rows', () => {
    expect(toCsv([])).toBe('\uFEFFdate,amount,direction,bank,merchant,person,category,narration\r\n')
  })
})

describe('toJson and file names', () => {
  it('round-trips rows', () => {
    expect(JSON.parse(toJson(mRows))).toEqual(mRows)
  })

  it('names files by month and format', () => {
    expect(exportFileName('all', 'csv')).toBe('upi-lab-all.csv')
    expect(exportFileName('2026-10', 'json')).toBe('upi-lab-2026-10.json')
  })
})
