import { describe, expect, it } from 'vitest'

import { parseCsv } from '@/lib/csv'
import { buildUpload, normalizeDate, parseAmount } from '@/lib/upload'

const mHdfc = 'UPI-SWIGGY-swiggy@icici-ICIC0DC0099-605951702291-ORDER'
const mKotak = 'UPI/RAHUL K/605951702292/dinner'

describe('parseCsv', () => {
  it('reads quoted commas, quotes and line breaks', () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n1,"two\nlines",3\n')).toEqual([
      ['a', 'b, c', 'say "hi"'],
      ['1', 'two\nlines', '3'],
    ])
  })
})

describe('normalizeDate', () => {
  it.each([
    ['2026-09-05', '2026-09-05'],
    ['05/09/2026', '2026-09-05'],
    ['5-9-26', '2026-09-05'],
    ['05 Sep 2026', '2026-09-05'],
    ['05-SEPT-2026', '2026-09-05'],
  ])('reads %s', (raw, expected) => {
    expect(normalizeDate(raw)).toBe(expected)
  })

  it('rejects impossible dates', () => {
    expect(normalizeDate('31/02/2026')).toBeNull()
    expect(normalizeDate('yesterday')).toBeNull()
  })
})

describe('parseAmount', () => {
  it('strips rupee signs, commas and brackets', () => {
    expect(parseAmount('₹1,10,000.50')).toBe(110000.5)
    expect(parseAmount('(450)')).toBe(-450)
    expect(parseAmount('')).toBeNull()
  })
})

describe('buildUpload', () => {
  it('reads a bank CSV with a preamble and split debit and credit columns', () => {
    const csv = [
      'Statement for account XXXX1234',
      'Date,Narration,Chq./Ref.No.,Withdrawal Amt.,Deposit Amt.',
      `05/09/26,${mHdfc},0000,"1,240.00",`,
      '06/09/26,NEFT SALARY GLOBEX,0000,,"50,000.00"',
    ].join('\n')
    const result = buildUpload('hdfc.csv', csv)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      date: '2026-09-05',
      amount: 1240,
      direction: 'debit',
      bank: 'hdfc',
      category: 'food_delivery',
      merchant: 'SWIGGY',
    })
    expect(result.skipped).toBe(1)
  })

  it('uses the chosen bank when the layout alone is ambiguous', () => {
    const csv = `date,description,amount\n2026-10-01,${mKotak},-500`
    const [row] = buildUpload('mine.csv', csv, 'kotak').rows
    expect(row).toMatchObject({ bank: 'kotak', direction: 'debit', amount: 500 })
  })

  it('reads plain JSON rows and full ledger rows', () => {
    const json = JSON.stringify([{ date: '2026-11-02', narration: mHdfc, amount: 300, direction: 'DR' }])
    expect(buildUpload('mine.json', json).rows[0]).toMatchObject({ amount: 300, direction: 'debit' })
  })

  it('explains why nothing could be read', () => {
    expect(() => buildUpload('bad.csv', 'date,narration,amount\nnope,hello,5')).toThrow('None of the 1 rows')
  })
})
